import { competency_category_enum } from '../generated/prisma/enums';

/** The order in which the three categories are shown. */
export const CATEGORY_ORDER: competency_category_enum[] = [
  competency_category_enum.BASIC,
  competency_category_enum.COMMON,
  competency_category_enum.CORE,
];
