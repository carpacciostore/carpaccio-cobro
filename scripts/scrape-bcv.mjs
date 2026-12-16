const url = "https://www.bcv.org.ve/";

function parseVzlaDecimal(raw) {
  if (!raw) return NaN;
  const clean = raw.replace(/\s+/g, "").trim();
  if (clean.includes(",")) {
    return parseFloat(clean.replace(/\./g, "").replace(",", "."));
  }
  return parseFloat(clean);
}

function stripTags(str) {
  return str.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

async function main() {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "es-VE,es;q=0.9,en;q=0.8"
    }
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al consultar ${url}`);
  }

  const html = await res.text();

  const dolarBlockMatch =
    html.match(/id=["']dolar["'][\s\S]{0,600}?<strong>\s*([\d.,]+)\s*<\/strong>/i) ||
    html.match(/>\s*USD\s*<[\s\S]{0,500}?<strong>\s*([\d.,]+)\s*<\/strong>/i);

  if (!dolarBlockMatch || !dolarBlockMatch[1]) {
    throw new Error("No se encontró el valor de USD en el HTML del BCV");
  }

  const rawRate = dolarBlockMatch[1].trim();
  const rate = parseVzlaDecimal(rawRate);

  if (Number.isNaN(rate) || rate <= 0) {
    throw new Error(`Tasa inválida extraída: "${rawRate}"`);
  }

  const fechaMatch =
    html.match(/Fecha\s*Valor[\s\S]{0,200}?<span[^>]*>([\s\S]*?)<\/span>/i) ||
    html.match(/Fecha\s*Valor\s*:?\s*([^\n<]+)/i);

  const fechaValor = fechaMatch ? stripTags(fechaMatch[1]) : "";

  const output = {
    rate,
    rawRate,
    fechaValor,
    source: "BCV Oficial (bcv.org.ve)",
    updatedAt: new Date().toISOString()
  };

  process.stdout.write(JSON.stringify(output, null, 2) + "\n");
}

main().catch((err) => {
  console.error("Error scraping BCV:", err.message);
  process.exit(1);
});
