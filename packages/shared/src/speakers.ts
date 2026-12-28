/** Roles whose name does not show that a woman plays them in our scenes. */
const WOMEN = new Set(['Врач', 'Администратор']);

/** Whose face a dialog shows. Russian names and roles of women end in -а/-я ("Сотрудница почты": the
 * first word counts). build-units checks it against the voice of every line. */
export const isWoman = (who: string) => WOMEN.has(who) || /[ая]$/i.test(who.split(' ')[0]);
