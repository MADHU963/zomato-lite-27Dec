/** The layout adds "| TasteBite" to titles. Skip that when the title already says TasteBite. */
export const pageTitle = (title: string) => (title.includes('TasteBite') ? { absolute: title } : title);
