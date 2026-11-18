export function groupBreakdownAllowed(eligibleCounts, minSample) {
  if (!eligibleCounts.length) return false;
  return eligibleCounts.every((count) => count >= minSample);
}

export function safeGroupId(targetGroupIds, eligibleByGroup, minSample) {
  if (targetGroupIds.length !== 1) return null;
  const groupId = targetGroupIds[0];
  if ((eligibleByGroup[groupId] || 0) < minSample) return null;
  return groupId;
}
