import type { Exercise } from '@sk/shared';
import type { Answer } from '../evaluate';

export interface ExerciseProps<T extends Exercise['type']> {
  ex: Extract<Exercise, { type: T }>;
  /** True once the answer was checked: inputs lock. */
  checked: boolean;
  answer: Answer | null;
  onChange: (a: Answer | null) => void;
}

/** On phones the task stays at the top and this part is centred in the room left below it.
 * On wide screens the whole exercise is centred instead (see LessonPlayer). */
export const Middle = ({ children }: { children: React.ReactNode }) => <div className="my-auto w-full sm:my-0">{children}</div>;

/** Outer box of an exercise: takes the full height on phones, so Middle has room to centre in. */
export const exerciseCls = 'flex flex-1 flex-col sm:block sm:flex-none';

export const Title = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-3 text-xl sm:mb-5 sm:text-2xl font-bold text-slate-800">{children}</h2>
);
