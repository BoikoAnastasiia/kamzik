import type { Exercise } from '@sk/shared';
import type { Answer } from '../evaluate';

export interface ExerciseProps<T extends Exercise['type']> {
  ex: Extract<Exercise, { type: T }>;
  /** True once the answer was checked: inputs lock. */
  checked: boolean;
  answer: Answer | null;
  onChange: (a: Answer | null) => void;
}

export const Title = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-3 text-xl sm:mb-5 sm:text-2xl font-bold text-slate-800">{children}</h2>
);
