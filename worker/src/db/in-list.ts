import { sql } from "drizzle-orm";

/**
 * Values for `inArray(column, inList(values))`, bound as one JSON parameter however many there are. D1 allows
 * 100 bound values a query, so a list that can grow (an account's forms, a week's owners) can't bind one each.
 */
export const inList = (values: string[]) => sql`(SELECT value FROM json_each(${JSON.stringify(values)}))`;
