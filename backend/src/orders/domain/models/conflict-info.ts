export interface FieldConflict {
  original: string;
  yourChange: string;
  serverChange: string;
  chosen?: 'yours' | 'server';
}

export interface ConflictInfo {
  localChanges: Record<string, { old: string; new: string }>;
  serverChanges: Record<string, { old: string; new: string }>;
  fieldConflicts: Record<string, FieldConflict>;
}
