/** What a batch delete did: what went, and what did not with the reason. */
export type BulkResult<T> = { deleted: T[]; failed: { item: T; error: unknown }[] };

/**
 * Deletes the items one after another, carrying on after a failure so one refusal (a patient with appointments, say)
 * does not stop the rest. One by one keeps the server's load gentle; the batch is only ever a few dozen.
 */
export async function deleteAll<T>(items: readonly T[], remove: (item: T) => Promise<void>): Promise<BulkResult<T>> {
  const result: BulkResult<T> = { deleted: [], failed: [] };
  for (const item of items) {
    try {
      await remove(item);
      result.deleted.push(item);
    } catch (error) {
      result.failed.push({ item, error });
    }
  }
  return result;
}
