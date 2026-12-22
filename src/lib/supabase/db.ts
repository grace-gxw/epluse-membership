import type { Database } from './database'

type Fns = Database['public']['Functions']
/** The generated types, plus what the generator cannot know: any argument of our database functions may be null. */
export type Db = Omit<Database, 'public'> & { public: Omit<Database['public'], 'Functions'> & {
  Functions: { [F in keyof Fns]: Omit<Fns[F], 'Args'> & { Args: { [A in keyof Fns[F]['Args']]: Fns[F]['Args'][A] | null } } }
} }
