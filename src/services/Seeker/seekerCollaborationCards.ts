import { settlementPreviewFromApi, type SettlementPreview } from "@/services/Collaboration/settlementPreview";
import type { CollaborationCard, SeekerAgreement } from "./seekerCollaborationApi";

function fullProgress(card: CollaborationCard) {
  const supplied = card.progress?.total_steps;
  const total = typeof supplied === "number" && Number.isSafeInteger(supplied) && supplied > 0 ? supplied : 5;
  return { completed_steps: total, total_steps: total };
}

// Never mark an active card complete from a summary alone. The detail endpoint
// supplies the same delivery, approval and settlement evidence as the detail page.
export async function resolveCollaborationCards(
  input: CollaborationCard[],
  readDetail: (id: string) => Promise<SeekerAgreement>,
) {
  const cards = input.map(card => card.status === "completed" ? { ...card, progress: fullProgress(card) } : card);
  const previews: { id: string; title: string; preview: SettlementPreview }[] = [];
  const candidates = cards.flatMap((card, index) => card.status === "in_progress" ? [index] : []);
  // Bound concurrency, and preserve the server card if an individual detail request fails.
  // The normal query polling retries failed lookups without inventing completion.
  for (let start = 0; start < candidates.length; start += 5) {
    const batch = candidates.slice(start, start + 5);
    const results = await Promise.allSettled(batch.map(index => readDetail(String(cards[index].contract_id))));
    results.forEach((result, offset) => {
      if (result.status !== "fulfilled") return;
      const index = batch[offset], card = cards[index], detail = result.value;
      if (detail.id !== card.contract_id || detail.job_posting_id !== card.job_posting_id) return;
      const preview = settlementPreviewFromApi(detail);
      if (preview) {
        cards[index] = { ...card, settlementPreview: true, progress: fullProgress(card) };
        previews.push({ id: String(card.contract_id), title: card.title, preview });
      } else if (detail.status === "completed") {
        cards[index] = { ...card, status: "completed", progress: fullProgress(card) };
      }
    });
  }
  return { cards, previews };
}
