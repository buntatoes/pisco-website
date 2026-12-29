// Cloudflare Worker for pisco.lol: serves static photographs and pages
// alongside lightweight JSON endpoints (/api/fact, /api/health).

const EDGE_FACTS = [
  {
    id: 1,
    category: "Distillation",
    title: "No wood aging or dilution in Peru",
    fact: "Peruvian Denomination of Origin rules require Pisco to be distilled once in copper stills directly to bottling strength (38% to 48% ABV), rested in inert vessels, and bottled without added water, sugar, or coloring."
  },
  {
    id: 2,
    category: "History",
    title: "The 1613 Ica testament",
    fact: "One of the earliest archival records of grape aguardiente production in Ica, Peru appears in the 1613 will of Pedro Manuel 'el Griego', which lists copper distilling equipment and clay storage jars."
  },
  {
    id: 3,
    category: "Chile",
    title: "1931 decree and Pisco Elqui",
    fact: "Chile established its official Denomination of Origin for Pisco on May 15, 1931, and in 1936 renamed the town of La Union in the Elqui Valley to Pisco Elqui."
  },
  {
    id: 4,
    category: "Cocktails",
    title: "Origins of the modern Pisco Sour",
    fact: "Victor Vaughen Morris introduced an early Pisco Sour at Morris' Bar in Lima around 1916-1920. His bartender Mario Bruiget later added whipped egg white and drops of Angostura bitters."
  },
  {
    id: 5,
    category: "Distillation",
    title: "Roughly 8 kg of grapes per bottle",
    fact: "A single 750 mL bottle of Peruvian Pisco Puro typically requires 6 to 10 kilograms of fresh grapes because no neutral spirit or water is added after distillation."
  },
  {
    id: 6,
    category: "History",
    title: "San Francisco's Pisco Punch",
    fact: "In the late 1800s, Duncan Nicol's Bank Exchange Saloon in San Francisco popularized Pisco Punch—a bright mix of Pisco, pineapple, and citrus known for being deceptively strong."
  },
  {
    id: 7,
    category: "Peru",
    title: "From Quechua 'pisqu'",
    fact: "The word 'pisco' traces back to the Quechua word 'pisqu' ('little bird'), shared with the bird-rich coastal valley, the port of Pisco, and the conical clay amphorae used to ship the harvest."
  },
  {
    id: 8,
    category: "Cocktails",
    title: "Why bitters top the foam",
    fact: "Three drops of Angostura bitters on the egg-white cap serve a practical role as well as a visual one: spice and gentian aromatics soften any raw egg smell as you lift the glass."
  }
];

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
      ...extraHeaders,
    },
  });
}

function secureRandomIndex(length) {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % length;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "content-type",
        },
      });
    }

    if (url.pathname === "/api/health") {
      console.log(JSON.stringify({ event: "health_check", colo: request.cf?.colo || "EDGE" }));
      return jsonResponse({
        ok: true,
        domain: "pisco.lol",
        runtime: "cloudflare-workers",
        colo: request.cf?.colo || "EDGE",
        timestamp: new Date().toISOString(),
      });
    }

    if (url.pathname === "/api/fact") {
      const idParam = Number(url.searchParams.get("id"));
      const picked = Number.isInteger(idParam) && idParam >= 1 && idParam <= EDGE_FACTS.length
        ? EDGE_FACTS[idParam - 1]
        : EDGE_FACTS[secureRandomIndex(EDGE_FACTS.length)];
      console.log(JSON.stringify({ event: "fact_fetch", factId: picked.id, category: picked.category }));
      return jsonResponse(
        { ok: true, count: EDGE_FACTS.length, fact: picked },
        200,
        { "cache-control": "no-cache" }
      );
    }

    return env.ASSETS.fetch(request);
  },
};
