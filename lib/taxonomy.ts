/**
 * Shared vocabulary: sector tags, how skills/interests map onto them, and
 * alias tables used to normalise schools and companies so "IITB",
 * "IIT-Bombay" and "Indian Institute of Technology, Bombay" all compare equal.
 */

export const SECTOR_TAGS: { tag: string; label: string }[] = [
  { tag: "fintech", label: "Fintech" },
  { tag: "payments", label: "Payments" },
  { tag: "investing", label: "Investing" },
  { tag: "ai", label: "AI" },
  { tag: "genai", label: "GenAI / LLMs" },
  { tag: "voice-ai", label: "Voice AI" },
  { tag: "nlp", label: "NLP" },
  { tag: "computer-vision", label: "Computer vision" },
  { tag: "devtools", label: "Developer tools" },
  { tag: "api", label: "APIs / infra" },
  { tag: "open-source", label: "Open source" },
  { tag: "data", label: "Data" },
  { tag: "saas", label: "B2B SaaS" },
  { tag: "consumer", label: "Consumer apps" },
  { tag: "ecommerce", label: "E-commerce" },
  { tag: "quick-commerce", label: "Quick commerce" },
  { tag: "edtech", label: "Edtech" },
  { tag: "healthtech", label: "Healthtech" },
  { tag: "hardware", label: "Hardware" },
  { tag: "robotics", label: "Robotics" },
  { tag: "mobility", label: "Mobility" },
  { tag: "crypto", label: "Crypto" },
  { tag: "recruiting", label: "Recruiting / HR" },
  { tag: "legal", label: "Legal" },
  { tag: "proptech", label: "Proptech" },
  { tag: "social-impact", label: "Social impact" },
];

export const tagLabel = (t: string) =>
  SECTOR_TAGS.find((s) => s.tag === t)?.label ?? t.replace(/-/g, " ");

/** keyword (lowercase) → tags it signals. Matched against skills, interests, projects, about. */
export const SIGNALS: Record<string, string[]> = {
  "machine learning": ["ai"], ml: ["ai"], "deep learning": ["ai"], pytorch: ["ai"], tensorflow: ["ai"],
  keras: ["ai"], "scikit-learn": ["ai", "data"], "data science": ["ai", "data"], "computer vision": ["computer-vision", "ai"],
  opencv: ["computer-vision"], yolo: ["computer-vision"], nlp: ["nlp", "ai"], "natural language": ["nlp", "ai"],
  transformers: ["nlp", "genai"], "hugging face": ["genai", "ai"], llm: ["genai", "ai"], llms: ["genai", "ai"],
  "generative ai": ["genai", "ai"], genai: ["genai", "ai"], langchain: ["genai"], rag: ["genai"], "prompt engineering": ["genai"],
  ollama: ["genai"], openai: ["genai"], agents: ["genai", "ai"], speech: ["voice-ai"], asr: ["voice-ai"], tts: ["voice-ai"],
  voice: ["voice-ai"], whisper: ["voice-ai"],
  node: ["api"], "node.js": ["api"], express: ["api"],
  django: ["api"], flask: ["api"], fastapi: ["api"], "spring boot": ["api"], go: ["api", "devtools"], golang: ["api", "devtools"],
  rust: ["devtools"], graphql: ["api", "devtools"], rest: ["api"], grpc: ["api"], microservices: ["api"],
  kubernetes: ["devtools"], docker: ["devtools"], devops: ["devtools"], terraform: ["devtools"], "ci/cd": ["devtools"],
  aws: ["devtools"], gcp: ["devtools"], linux: ["devtools"], compiler: ["devtools"], cli: ["devtools"],
  "open source": ["open-source"], "open-source": ["open-source"], gsoc: ["open-source"], "google summer of code": ["open-source"],
  sql: ["data"], postgres: ["data"], postgresql: ["data"], spark: ["data"], airflow: ["data"], kafka: ["data", "api"],
  "data engineering": ["data"], analytics: ["data"], tableau: ["data"], "power bi": ["data"], dbt: ["data"],
  "react native": ["consumer"], flutter: ["consumer"], android: ["consumer"], ios: ["consumer"], swift: ["consumer"],
  kotlin: ["consumer"], mobile: ["consumer"], figma: ["consumer"], "ui/ux": ["consumer"], ux: ["consumer"],
  finance: ["fintech"], fintech: ["fintech"], trading: ["investing", "fintech"], "stock market": ["investing", "fintech"],
  investing: ["investing", "fintech"], quant: ["investing", "fintech"], payments: ["payments", "fintech"], upi: ["payments", "fintech"],
  banking: ["fintech"], blockchain: ["crypto"], solidity: ["crypto"], web3: ["crypto"], ethereum: ["crypto"], bitcoin: ["crypto"],
  crypto: ["crypto"], "e-commerce": ["ecommerce"], ecommerce: ["ecommerce"], shopify: ["ecommerce"],
  teaching: ["edtech"], tutoring: ["edtech"], education: ["edtech"], edtech: ["edtech"], mentoring: ["edtech"],
  health: ["healthtech"], healthcare: ["healthtech"], medical: ["healthtech"], biology: ["healthtech"], bioinformatics: ["healthtech"],
  embedded: ["hardware"], arduino: ["hardware"], "raspberry pi": ["hardware"], iot: ["hardware"], pcb: ["hardware"],
  verilog: ["hardware"], vlsi: ["hardware"], robotics: ["robotics", "hardware"], ros: ["robotics"], drone: ["robotics", "hardware"],
  hyperloop: ["hardware", "mobility"], ev: ["mobility", "hardware"], logistics: ["mobility"], maps: ["mobility"],
  recruiting: ["recruiting"], hiring: ["recruiting"], hr: ["recruiting"], law: ["legal"], legal: ["legal"], policy: ["social-impact", "legal"],
  "real estate": ["proptech"], volunteering: ["social-impact"], ngo: ["social-impact"], nonprofit: ["social-impact"],
  "social impact": ["social-impact"], sustainability: ["social-impact"],
};

/** Company-tag aliases so a company's own tags hit the user's chosen sectors. */
export const TAG_FAMILY: Record<string, string[]> = {
  "banking-infra": ["fintech", "api"],
  lending: ["fintech"],
  smb: ["saas"],
  b2b: ["saas"],
  enterprise: ["saas"],
  "hr-tech": ["recruiting"],
  logistics: ["mobility"],
  insurance: ["fintech", "healthtech"],
  marketing: ["saas"],
  events: ["saas"],
  govtech: ["social-impact"],
  cloud: ["devtools"],
};

export function expandCompanyTags(tags: string[]): Set<string> {
  const out = new Set(tags);
  for (const t of tags) for (const x of TAG_FAMILY[t] ?? []) out.add(x);
  return out;
}

/* ------------------------------ schools ------------------------------ */

const IIT_CAMPUSES = [
  "Bombay", "Delhi", "Madras", "Kanpur", "Kharagpur", "Roorkee", "Guwahati", "Hyderabad", "Indore", "BHU",
  "Varanasi", "Bhubaneswar", "Gandhinagar", "Ropar", "Patna", "Jodhpur", "Mandi", "Tirupati", "Palakkad",
  "Jammu", "Dharwad", "Bhilai", "Goa",
];
const NIT_CAMPUSES = [
  "Trichy", "Tiruchirappalli", "Warangal", "Surathkal", "Karnataka", "Calicut", "Rourkela", "Allahabad",
  "Kurukshetra", "Durgapur", "Jaipur", "Nagpur", "Silchar", "Jamshedpur", "Hamirpur", "Bhopal", "Patna",
  "Raipur", "Agartala", "Srinagar", "Delhi", "Goa", "Meghalaya", "Puducherry", "Uttarakhand",
];
const IIIT_CAMPUSES = ["Hyderabad", "Bangalore", "Delhi", "Allahabad", "Gwalior", "Jabalpur", "Pune", "Lucknow", "Guwahati"];

const SCHOOL_ALIASES: [RegExp, string][] = [
  [/\biit\s*\(?\s*ism\s*\)?\s*dhanbad\b|\bism\s+dhanbad\b|\biit\s+dhanbad\b|indian school of mines/i, "IIT (ISM) Dhanbad"],
  [/\biit\s*\(?\s*bhu\s*\)?(\s*varanasi)?\b|\biit\s+varanasi\b/i, "IIT (BHU) Varanasi"],
  [/\biitb\b|\biit[\s-]*b\b(?![a-z])/i, "IIT Bombay"],
  [/\biitd\b|\biit[\s-]*d\b(?![a-z])/i, "IIT Delhi"],
  [/\biitm\b(?!\s*gwalior)|\biit[\s-]*m\b(?![a-z])/i, "IIT Madras"],
  [/\biitk\b|\biit[\s-]*k\b(?![a-z])/i, "IIT Kanpur"],
  [/\biitkgp\b|\biit[\s-]*kgp\b/i, "IIT Kharagpur"],
  [/\biitr\b/i, "IIT Roorkee"],
  [/\biith\b/i, "IIT Hyderabad"],
  [/\biitg\b/i, "IIT Guwahati"],
  [/birla institute of technology\s*(and|&)\s*science|\bbits\b[\s,-]*(pilani|goa|hyderabad|dubai)?/i, "BITS Pilani"],
  [/birla institute of technology(,?\s*mesra)?|\bbit\s+mesra\b/i, "Birla Institute of Technology"],
  [/delhi technological university|\bdtu\b|delhi college of engineering|\bdce\b/i, "Delhi Technological University"],
  [/netaji subhas|\bnsut\b|\bnsit\b/i, "NSUT Delhi"],
  [/vellore institute of technology|\bvit\b(?!\s*ap)/i, "VIT Vellore"],
  [/manipal institute of technology|\bmit manipal\b|manipal academy|manipal university/i, "Manipal Institute of Technology"],
  [/\bsrm\b/i, "SRM University"],
  [/anna university|college of engineering,?\s*guindy|\bceg\b/i, "Anna University"],
  [/jadavpur/i, "Jadavpur University"],
  [/thapar/i, "Thapar Institute"],
  [/\bpes\s*(university|institute|it)?\b|\bpesit\b/i, "PES University"],
  [/r\.?\s*v\.?\s*college of engineering|\brvce\b/i, "RV College of Engineering"],
  [/\bbms\s*college|\bbmsce\b/i, "BMS College of Engineering"],
  [/college of engineering,?\s*pune|\bcoep\b/i, "COEP Pune"],
  [/\bvjti\b|veermata jijabai/i, "VJTI Mumbai"],
  [/\bitm\b[\s,]*gwalior/i, "ITM Gwalior"],
  [/\bcdac\b|c-dac/i, "CDAC"],
  [/indian school of business|\bisb\b/i, "ISB"],
  [/\bxlri\b/i, "XLRI"],
  [/wilson college/i, "Wilson College, Mumbai"],
  [/st\.?\s*stephen'?s/i, "St. Stephen's College"],
  [/shri ram college of commerce|\bsrcc\b/i, "SRCC"],
  [/university of delhi|delhi university|\bdu\b(?=\W)/i, "Delhi University"],
  [/stanford/i, "Stanford University"],
  [/harvard/i, "Harvard University"],
  [/oxford/i, "University of Oxford"],
  [/cambridge/i, "University of Cambridge"],
  [/carnegie mellon|\bcmu\b/i, "Carnegie Mellon University"],
  [/eth\s*z(ü|u)rich|\beth\b/i, "ETH Zurich"],
  [/massachusetts institute of technology|\bmit\b(?!\s*manipal)/i, "MIT"],
  [/uc berkeley|university of california,?\s*berkeley|\bberkeley\b/i, "UC Berkeley"],
  [/\bucla\b|university of california,?\s*los angeles/i, "UCLA"],
  [/\buiuc\b|urbana[\s-]champaign/i, "UIUC"],
  [/columbia university/i, "Columbia University"],
  [/duke university/i, "Duke University"],
  [/university of manchester/i, "University of Manchester"],
  [/nanyang|\bntu\b/i, "NTU Singapore"],
  [/national university of singapore|\bnus\b/i, "NUS"],
  [/georgia tech|georgia institute of technology/i, "Georgia Tech"],
];

export function normalizeSchool(raw: string): string {
  const s = raw.trim().replace(/\s+/g, " ");
  if (!s) return s;
  let m = s.match(/indian institute of technology[\s,(-]*(?:\(?\s*ism\s*\)?\s*)?([a-z]+)/i);
  if (m) {
    const campus = IIT_CAMPUSES.find((c) => c.toLowerCase() === m![1].toLowerCase());
    if (m[1].toLowerCase() === "dhanbad") return "IIT (ISM) Dhanbad";
    if (campus) return `IIT ${campus}`;
  }
  for (const [re, canon] of SCHOOL_ALIASES) if (re.test(s)) return canon;
  m = s.match(/\biit[\s-]+([a-z]+)/i);
  if (m) {
    const campus = IIT_CAMPUSES.find((c) => c.toLowerCase() === m![1].toLowerCase());
    if (campus) return `IIT ${campus}`;
  }
  m = s.match(/national institute of technology[\s,(-]*([a-z]+)|\bnit[\s-]+([a-z]+)/i);
  if (m) {
    const c = (m[1] || m[2]).toLowerCase();
    const campus = NIT_CAMPUSES.find((x) => x.toLowerCase() === c);
    if (campus) return `NIT ${campus === "Tiruchirappalli" ? "Trichy" : campus === "Karnataka" ? "Surathkal" : campus}`;
  }
  m = s.match(/international institute of information technology[\s,(-]*([a-z]+)|\biiit[\s-]+([a-z]+)/i);
  if (m) {
    const c = (m[1] || m[2]).toLowerCase();
    const campus = IIIT_CAMPUSES.find((x) => x.toLowerCase() === c);
    if (campus) return `IIIT ${campus}`;
  }
  m = s.match(/indian institute of management[\s,(-]*([a-z]+)|\biim[\s-]+([a-z]+)/i);
  if (m) {
    const c = m[1] || m[2];
    return `IIM ${c[0].toUpperCase()}${c.slice(1).toLowerCase()}`;
  }
  return s;
}

/** Network a school belongs to — used for the weaker "same network" tie. */
export function schoolNetwork(school: string): string | null {
  if (/^IIT\b/.test(school)) return "IIT";
  if (/^NIT\b/.test(school)) return "NIT";
  if (/^IIIT\b/.test(school)) return "IIIT";
  if (/^IIM\b/.test(school)) return "IIM";
  return null;
}

/** Schools Sutra can spot inside raw CV text. */
export const SCHOOL_PATTERNS: RegExp[] = [
  /indian institute of technology[\s,(-]*(?:\(?ism\)?\s*)?[a-z]+/gi,
  /\biit\s*\(?\s*(?:ism|bhu)\s*\)?\s*[a-z]*/gi,
  /\biit[\s-]+(?:bombay|delhi|madras|kanpur|kharagpur|roorkee|guwahati|hyderabad|indore|bhubaneswar|gandhinagar|ropar|patna|jodhpur|mandi|tirupati|palakkad|jammu|dharwad|bhilai|goa|varanasi|dhanbad)\b/gi,
  /\biit(?:b|d|m|k|kgp|r|h|g)\b/gi,
  /national institute of technology[\s,(-]*[a-z]+/gi,
  /\bnit[\s-]+[a-z]+/gi,
  /international institute of information technology[\s,(-]*[a-z]+/gi,
  /\biiit[\s-]+[a-z]+/gi,
  /indian institute of management[\s,(-]*[a-z]+/gi,
  /\biim[\s-]+[a-z]+/gi,
  ...SCHOOL_ALIASES.map(([re]) => new RegExp(re.source, "gi")),
];

/* ----------------------------- companies ----------------------------- */

export const KNOWN_COMPANIES = [
  "Google", "Microsoft", "Amazon", "AWS", "Meta", "Facebook", "Apple", "Netflix", "Adobe", "Atlassian", "Salesforce",
  "Oracle", "IBM", "Intel", "Nvidia", "NVIDIA", "Qualcomm", "Cisco", "VMware", "SAP", "Siemens", "Bosch", "Samsung",
  "Sony", "Uber", "LinkedIn", "Twitter", "Yahoo", "Stripe", "PayPal", "Visa", "Mastercard", "American Express",
  "Goldman Sachs", "JPMorgan", "JP Morgan", "Morgan Stanley", "Deutsche Bank", "Barclays", "Nomura", "Citi",
  "McKinsey", "BCG", "Bain", "Deloitte", "Accenture", "EY", "KPMG", "PwC", "Infosys", "TCS", "Wipro", "HCL",
  "Tech Mahindra", "L&T", "Reliance", "Jio", "Airtel", "Tata", "Mahindra", "ITC", "HUL", "Schlumberger",
  "Flipkart", "Myntra", "Swiggy", "Zomato", "Blinkit", "Zepto", "Paytm", "PhonePe", "Razorpay", "Cashfree",
  "CRED", "Zerodha", "Groww", "Upstox", "smallcase", "Meesho", "ShareChat", "InMobi", "Freshworks", "Zoho",
  "Media.net", "Directi", "Sprinklr", "Postman", "BrowserStack", "Hasura", "Atlan", "Dream11", "MPL", "Juspay",
  "Ola", "Ola Electric", "Krutrim", "Rapido", "Tata 1mg", "PharmEasy", "Nykaa", "OYO", "MakeMyTrip", "Cleartax",
  "Clear", "Tracxn", "Shadowfax", "Delhivery", "Dunzo", "Unacademy", "BYJU'S", "Byju's", "Vedantu", "PhysicsWallah",
  "upGrad", "Scaler", "InterviewBit", "HackerEarth", "HackerRank", "GeeksforGeeks", "Coding Ninjas", "Khatabook",
  "OkCredit", "Vahan", "Writesonic", "FamPay", "Leena AI", "Sarvam", "Sarvam AI", "AI4Bharat", "Microsoft Research",
  "Google Research", "IBM Research", "ISRO", "DRDO", "Walmart", "Walmart Labs", "Intuit", "Thoughtworks",
  "Accel", "Sequoia", "Peak XV", "Nexus Venture Partners", "Lightspeed", "Blume", "Elevation", "Ittiam Systems",
  "SoFi", "Coinbase", "Agara AI", "Enterpret", "Equal", "Memer", "Naspers", "ICICI", "HDFC", "Axis Bank", "Kotak",
  "Lenskart", "boAt", "Urban Company", "Zetwerk", "Licious", "Jupiter", "Slice", "Fi", "Navi", "Acko", "Ather",
  "Spinny", "Cars24", "Swiggy Instamart", "Glean", "Rippling", "Databricks", "Snowflake", "Confluent", "MongoDB",
  "Proofr", "Weekday", "Bolna", "Clueso", "SuperKalam", "DrDroid", "Codingal", "Decentro", "Rowboat Labs",
  "Optifye", "Infinity", "Paasa", "Zuddl", "GoSats", "Landeed", "Loop Health", "Morphle", "Inito", "Adalat AI",
  "Desklamp", "TeliportMe", "Reliance Power", "Skillovate", "Phoenix Live", "GoLorry", "ClinMD", "Labstreet",
  "SocialCops", "Downcase", "34 Cross", "FreeCharge", "Snapdeal", "PaisaBack", "Eduflix", "Coursavy",
  "Supreme Court of India", "UIDAI (Aadhaar)", "Shopify", "Notion", "Figma", "Canva", "Vercel", "Supabase",
];

/** Aliases that should compare equal (lowercase → canonical lowercase). */
const COMPANY_ALIASES: Record<string, string> = {
  facebook: "meta",
  "jp morgan": "jpmorgan",
  "jpmorgan chase": "jpmorgan",
  aws: "amazon",
  "amazon web services": "amazon",
  "walmart labs": "walmart",
  "walmart global tech": "walmart",
  "byju's": "byjus",
  byjus: "byjus",
  "sarvam ai": "sarvam",
  "ola electric": "ola",
  "olakrutrim": "krutrim",
  cleartax: "clear",
  "paytm money": "paytm",
  "icici securities": "icici",
  "swiggy instamart": "swiggy",
  "google research": "google",
  "google deepmind": "google",
  "microsoft research": "microsoft",
  "microsoft research india": "microsoft",
  "ibm research": "ibm",
  nvidia: "nvidia",
  "uidai (aadhaar)": "uidai",
  aadhaar: "uidai",
};

export function companyKey(name: string): string {
  const k = name.toLowerCase().replace(/\s+/g, " ").replace(/[.,]$/, "").trim();
  return COMPANY_ALIASES[k] ?? k;
}

/* ------------------------------- skills ------------------------------ */

export const KNOWN_SKILLS = [
  "Python", "Java", "JavaScript", "TypeScript", "C++", "C", "C#", "Go", "Golang", "Rust", "Kotlin", "Swift", "Ruby",
  "PHP", "Scala", "R", "MATLAB", "SQL", "Bash", "Solidity", "Dart", "Elixir", "Haskell",
  "React", "Next.js", "Vue", "Angular", "Svelte", "Node.js", "Express", "NestJS", "Django", "Flask", "FastAPI",
  "Spring Boot", "Rails", "Laravel", "GraphQL", "REST", "gRPC", "Tailwind", "HTML", "CSS", "Redux",
  "React Native", "Flutter", "Android", "iOS", "SwiftUI", "Jetpack Compose",
  "PostgreSQL", "Postgres", "MySQL", "MongoDB", "Redis", "Elasticsearch", "Kafka", "RabbitMQ", "Cassandra",
  "DynamoDB", "Firebase", "Supabase", "SQLite", "Spark", "Airflow", "dbt", "Snowflake", "BigQuery",
  "AWS", "GCP", "Azure", "Docker", "Kubernetes", "Terraform", "Linux", "Git", "CI/CD", "Nginx", "Vercel",
  "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow", "Keras", "scikit-learn", "Pandas", "NumPy",
  "Computer Vision", "OpenCV", "NLP", "Transformers", "Hugging Face", "LLMs", "LLM", "LangChain", "RAG",
  "Generative AI", "Prompt Engineering", "Ollama", "Data Science", "Data Engineering", "Statistics",
  "Tableau", "Power BI", "Excel", "Figma", "UI/UX", "Product Management", "A/B Testing", "SEO", "Growth",
  "Embedded", "Arduino", "Raspberry Pi", "IoT", "Verilog", "VLSI", "ROS", "Robotics", "CAD", "SolidWorks",
  "Blockchain", "Web3", "Ethereum", "Microservices", "System Design", "Distributed Systems", "DSA",
  "Competitive Programming", "Open Source", "Agents", "Whisper", "Speech",
];

export const KNOWN_INTERESTS = [
  "chess", "cricket", "football", "basketball", "badminton", "table tennis", "tennis", "running", "marathon",
  "cycling", "trekking", "hiking", "swimming", "music", "guitar", "piano", "singing", "photography", "reading",
  "writing", "blogging", "poetry", "quizzing", "debating", "mun", "theatre", "dance", "gaming", "esports",
  "anime", "travel", "cooking", "fitness", "yoga", "startups", "investing", "stock market", "volunteering",
  "teaching", "open source", "hackathons", "competitive programming", "robotics", "astronomy", "design",
  "painting", "sketching", "film", "filmmaking", "podcasting", "public speaking", "entrepreneurship",
  "philosophy", "f1", "formula 1", "hyperloop", "space", "research", "angel investing", "social impact",
  "public policy", "law", "machine learning", "quantum computing", "consumer apps", "hardware", "nlp", "speech",
];

export const INDIAN_CITIES = [
  "Bengaluru", "Bangalore", "Mumbai", "New Delhi", "Delhi", "Gurugram", "Gurgaon", "Noida", "Hyderabad", "Chennai",
  "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Chandigarh", "Indore", "Bhopal", "Lucknow", "Kanpur", "Patna", "Kochi",
  "Coimbatore", "Mysuru", "Mysore", "Mangaluru", "Mangalore", "Nagpur", "Surat", "Vadodara", "Bhubaneswar",
  "Visakhapatnam", "Vijayawada", "Guwahati", "Dehradun", "Ranchi", "Raipur", "Thiruvananthapuram", "Goa",
  "Varanasi", "Prayagraj", "Allahabad", "Kota", "Udaipur", "Jodhpur", "Amritsar", "Ludhiana", "Nashik", "Madurai",
  "Tiruchirappalli", "Trichy", "Warangal", "Roorkee", "Kharagpur", "Manipal", "Vellore", "Pilani",
];

const CITY_ALIASES: Record<string, string> = {
  bangalore: "Bengaluru",
  gurgaon: "Gurugram",
  delhi: "New Delhi",
  "new delhi": "New Delhi",
  "delhi ncr": "New Delhi",
  mysore: "Mysuru",
  mangalore: "Mangaluru",
  bombay: "Mumbai",
  trichy: "Tiruchirappalli",
  allahabad: "Prayagraj",
};

export function normalizeCity(c: string): string {
  const k = c.trim().toLowerCase();
  if (!k) return "";
  if (CITY_ALIASES[k]) return CITY_ALIASES[k];
  const hit = INDIAN_CITIES.find((x) => x.toLowerCase() === k);
  return hit ? (CITY_ALIASES[hit.toLowerCase()] ?? hit) : c.trim();
}

/** Cities that should count as "same metro" for the city reason. */
export function sameMetro(a: string, b: string): boolean {
  const ncr = new Set(["New Delhi", "Gurugram", "Noida"]);
  const A = normalizeCity(a);
  const B = normalizeCity(b);
  if (!A || !B) return false;
  if (A === B) return true;
  return ncr.has(A) && ncr.has(B);
}
