const tokenCount = value => Number.isSafeInteger(value) && value >= 0;

export function executionUsage({ usage, tokens, executionQuota, quotaReceipts, quality } = {}) {
  const total = usage?.total_tokens ?? tokens ??
    (tokenCount(usage?.input_tokens) && tokenCount(usage?.output_tokens)
      ? usage.input_tokens + usage.output_tokens : undefined);
  // Older reviews and API adapters could persist zero without a measurement.
  const legacyZero = total === 0 && (quality?.reviewed || usage?.calls) && usage?.partial === undefined;
  if (tokenCount(total) && !legacyZero) return { tokens: total, partial: Boolean(usage?.partial) };
  // Only accept a debit reported for this call. Account windows and snapshots
  // (including differences between them) are not execution receipts.
  const quotas = (Array.isArray(quotaReceipts) ? quotaReceipts : [executionQuota]).filter(quota =>
    ['daily', 'weekly'].includes(quota?.window) && Number.isFinite(quota.percent) && quota.percent >= 0 && quota.percent <= 100);
  return quotas.length ? { quotas } : null;
}

export function combinedUsage(first, second, manual) {
  const receipts = manual ? [executionUsage(second)] : [executionUsage(first), executionUsage(second)];
  const measured = receipts.filter(item => item?.tokens !== undefined);
  const usage = measured.length ? {
    total_tokens: measured.reduce((sum, item) => sum + item.tokens, 0),
    partial: measured.length < receipts.length || measured.some(item => item.partial),
  } : undefined;
  const quotas = usage ? [] : receipts.flatMap(item => item?.quotas || []);
  return { usage, tokens: undefined, executionQuota: undefined, quotaReceipts: quotas.length ? quotas : undefined };
}
