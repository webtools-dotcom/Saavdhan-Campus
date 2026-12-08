/** Where every rule and claim in the app comes from. Shown in the site footer. */
export interface Source {
  title: string;
  publisher: string;
  backs: string;
  url: string;
}

export const SOURCES: readonly Source[] = [
  {
    title: "National Guidelines for Rabies Prophylaxis, 2019",
    publisher: "National Rabies Control Programme, NCDC, Ministry of Health and Family Welfare",
    backs: "Exposure categories I–III, immunoglobulin for category III, vaccine schedules",
    url: "https://rabiesfreeindia.mohfw.gov.in/downloads",
  },
  {
    title: "Rabies: frequently asked questions (Q7, Q8)",
    publisher: "National Rabies Control Programme, Ministry of Health and Family Welfare",
    backs:
      "Washing the wound with soap and running water for 15 minutes; doses on days 0, 3, 7, 14, 28",
    url: "https://rabiesfreeindia.mohfw.gov.in/faq",
  },
  {
    title: "Rabies fact sheet",
    publisher: "World Health Organization",
    backs: "Rabies is almost always fatal once symptoms start and preventable with timely care",
    url: "https://www.who.int/news-room/fact-sheets/detail/rabies",
  },
  {
    title: "Order of 7 November 2025, 2025 INSC 1357, para 25",
    publisher: "Supreme Court of India",
    backs:
      "Duties of educational institutions: nodal officer, fencing, removal of dogs, preventing bites",
    url: "https://api.sci.gov.in/supremecourt/2025/41706/41706_2025_3_301_65687_FinalOrder_07-Nov-2025.pdf",
  },
  {
    title: "Report on the UGC advisory to colleges, December 2025",
    publisher: "The Indian Express, 1 January 2026",
    backs:
      "Nodal officer, logbook, reporting system, inspections and clinic readiness for colleges",
    url: "https://indianexpress.com/article/cities/pune/ugc-orders-dog-free-campus-sc-warning-pune-universities-10449710/",
  },
  {
    title: "ICMR-NIE national survey of dog bites, vaccination and rabies deaths",
    publisher: "The Lancet Infectious Diseases, 2025",
    backs: "About half of people who start the vaccine course do not finish it",
    url: "https://www.thelancet.com/journals/laninf/article/PIIS1473-3099%2824%2900490-0/abstract",
  },
];
