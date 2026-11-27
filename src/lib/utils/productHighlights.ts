import { cleanProductDescription } from "./productUtils";

export interface ProductHighlightItem {
  text: string;
}

export interface NormalizedSpec {
  key: string;
  value: string;
}

const COMMON_UNITS = 'W|kW|HP|V|kV|mV|A|mA|bar|psi|kg|g|Grams?|mm|cm|m|l|l/sec|l/s|mbar|Ah|mAh|Hz|kHz|MHz|RPM|°C|dB|sec|mins?|hours?|m²|cm²|mm²|Gbps|Mbps|%|Pcs';
const UNIT_REGEX = new RegExp(`^(.*?\\b\\d+[\\d.,]*\\s*(?:${COMMON_UNITS})?)\\s+([A-Z][A-Za-z0-9\\s/(),.-]{1,35})$`);

/**
 * Normalizes and extracts key-value specifications from varied and scraped data formats:
 * - Direct key-value objects
 * - Generic keys ('Detail', 'Specification', '') where value contains 'Key: Value' or 'Label Value'
 * - Concatenated specification blocks
 */
export function normalizeProductSpecs(specs: any[]): NormalizedSpec[] {
  const result: NormalizedSpec[] = [];
  if (!Array.isArray(specs)) return result;

  for (const s of specs) {
    let k = (s?.key || '').replace(/[\u200e\u200f]/g, '').trim();
    let v = cleanProductDescription((s?.value || '').replace(/[\u200e\u200f]/g, '').trim());
    if (!v || /^(n\/a|none|null|-)$/i.test(v)) continue;

    // Handle generic keys like 'Detail', 'Specification', ''
    if (/^(detail|specification|spec|general|attributes?)$/i.test(k) || !k) {
      if (v.includes(':')) {
        const parts = v.split(':');
        k = parts[0].trim();
        v = parts.slice(1).join(':').trim();
      } else {
        const labelMatch = v.match(/^(Brand|Model|Material|Colour|Color|Country of Origin|Type|Grade|Shape|Warranty|Finish|Coating|Usage\/Application)\s+(.*)$/i);
        if (labelMatch) {
          k = labelMatch[1].trim();
          v = labelMatch[2].trim();
        } else {
          const numMatch = v.match(/^([A-Za-z][a-zA-Z\s/(),.-]*?[A-Za-z)])\s+([0-9±].*)$/);
          if (numMatch) {
            k = numMatch[1].trim();
            v = numMatch[2].trim();
          } else {
            k = 'Feature';
          }
        }
      }
    }

    // Check if value contains concatenated 'Key: Value' pairs (e.g. Dimensions: ... Weight: ...)
    if (v.includes(':')) {
      const tokens = v.split(':');
      let currK = k;
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i].trim();
        if (i === tokens.length - 1) {
          if (currK && token) {
            result.push({ key: currK, value: token });
          }
        } else {
          const m = token.match(UNIT_REGEX);
          if (m) {
            const val = m[1].trim();
            const nextK = m[2].trim();
            if (currK && val) {
              result.push({ key: currK, value: val });
            }
            currK = nextK;
          } else {
            const simpleMatch = token.match(/^(.*?)\s+([A-Z][A-Za-z0-9\s/(),.-]{1,35})$/);
            if (simpleMatch) {
              const val = simpleMatch[1].trim();
              const nextK = simpleMatch[2].trim();
              if (currK && val) {
                result.push({ key: currK, value: val });
              }
              currK = nextK;
            } else {
              if (currK && token) {
                result.push({ key: currK, value: token });
              }
              currK = 'Specification';
            }
          }
        }
      }
      continue;
    }

    result.push({ key: k, value: v });
  }

  return result;
}

/**
 * Derives concise 2-3 line meaningful product details without headings:
 * 1. Application / Purpose / Overview sentence
 * 2. Key Dynamic Specs (clean and formatted)
 * 3. Highlights or key features
 */
export function getProductHighlights(product: any): ProductHighlightItem[] {
  if (!product) return [];

  // 1. If seller explicitly entered bullet points in `features`, prioritize them
  if (
    Array.isArray(product.features) &&
    product.features.length > 0 &&
    product.features.some((f: any) => typeof f === 'string' && f.trim().length > 0)
  ) {
    return product.features
      .filter((f: any) => typeof f === 'string' && f.trim().length > 0)
      .slice(0, 3)
      .map((f: string) => ({
        text: f.trim(),
      }));
  }

  const items: ProductHighlightItem[] = [];
  const specs = normalizeProductSpecs(product.specifications || []);
  const desc = (product.description || '').replace(/[\u200e\u200f]/g, '').trim();

  // 2. Application / Purpose / Overview sentence
  let sentence = '';
  if (/Application/i.test(desc)) {
    const part = desc.split(/Application/i)[1]?.replace(/^[:\s-]+/, '');
    if (part) {
      const clean = part.split(/Features|Warranty|Specifications|Notes|\n/i)[0];
      const match = clean.match(/^([^.!?]+[.!?]?)/);
      const res = (match ? match[1] : clean).trim();
      if (res.length > 15 && res.length < 240) {
        sentence = res;
      }
    }
  }

  if (!sentence && desc) {
    const lines = desc.split(/\n+/).map((l: string) => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (/^technical specifications/i.test(line)) continue;
      if (line.length > 25 && line.length < 240 && !/^[A-Za-z\s]+:\s/.test(line)) {
        const match = line.match(/^([^.!?]+[.!?]?)/);
        sentence = (match ? match[1] : line).trim();
        break;
      }
    }
  }

  if (sentence) {
    items.push({ text: sentence });
  }

  // 3. Top 2-3 key specs
  const priorityKeys = /^(range|accuracy|resolution|power|voltage|rated input power|capacity|container volume|material|dimensions|length|width|speed|airflow|pressure|battery|runtime|weight)$/i;
  const pickedSpecs: string[] = [];

  // Pass 1: High priority spec keys
  for (const s of specs) {
    if (priorityKeys.test(s.key) && s.value.length < 40 && !/^(n\/a|none|-)$/i.test(s.value)) {
      pickedSpecs.push(`${s.key}: ${s.value}`);
      if (pickedSpecs.length >= 3) break;
    }
  }

  // Pass 2: Any other distinct clean spec keys
  if (pickedSpecs.length < 3) {
    for (const s of specs) {
      if (
        !pickedSpecs.some(p => p.startsWith(s.key)) &&
        !/^(type of product|detail|scope of delivery|key feature|feature)$/i.test(s.key) &&
        s.value.length < 40 &&
        !/^(n\/a|none|-)$/i.test(s.value)
      ) {
        pickedSpecs.push(`${s.key}: ${s.value}`);
        if (pickedSpecs.length >= 3) break;
      }
    }
  }

  if (pickedSpecs.length > 0) {
    items.push({ text: pickedSpecs.join(' | ') });
  }

  // If we only have 1 line, try to add a standout feature or clean material
  if (items.length < 2) {
    const feature = specs.find(s => s.key === 'Feature' && s.value.length > 10 && s.value.length < 100);
    if (feature) {
      items.push({ text: feature.value });
    } else if (
      product.materials &&
      typeof product.materials === 'string' &&
      product.materials.trim().length > 0 &&
      product.materials.trim().length < 30
    ) {
      items.push({ text: `Material: High-grade ${product.materials.trim()} construction.` });
    }
  }

  // Fallback if empty
  if (items.length === 0) {
    const brand = product.brand ? `${product.brand} ` : '';
    const cat = product.category || 'industrial equipment';
    items.push({ text: `Genuine ${brand}${cat} designed for professional performance and industrial durability.` });
  }

  return items;
}
