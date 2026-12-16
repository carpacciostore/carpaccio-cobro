const url = `https://www.bcv.org.ve/?_t=${Date.now()}`;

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
  console.error("Consultando:", url);

  const res = await fetch(url, {
    redirect: "follow",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Accept":
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "es-VE,es;q=0.9,en;q=0.8",
      "Cache-Control": "no-cache"
    }
  });

  const html = await res.text();
  const textOnly = stripTags(html);

  console.error(`HTTP Status: ${res.status} | Final URL: ${res.url} | Bytes: ${html.length}`);

  const usdMatch =
    html.match(/id=["']dolar["'][\s\S]{0,1500}?(\d{1,3}(?:\.\d{3})*,\d{2,10})/i) ||
    html.match(/>\s*USD\s*<[\s\S]{0,1500}?(\d{1,3}(?:\.\d{3})*,\d{2,10})/i) ||
    textOnly.match(/\bUSD\b[\s\S]{0,120}?(\d{1,3}(?:\.\d{3})*,\d{2,10})/i);

  if (!usdMatch || !usdMatch[1]) {
    console.error("HTML crudo (primeros 500 chars):", html.slice(0, 500));
    throw new Error("No se encontró el valor de USD en el HTML del BCV");
  }

  const rawRate = usdMatch[1].trim();
  const rate = parseVzlaDecimal(rawRate);

  if (Number.isNaN(rate) || rate <= 0) {
    throw new Error(`Tasa inválida extraída: "${rawRate}"`);
  }

  const fechaMatch =
    textOnly.match(/Fecha\s*Valor\s*:?\s*([A-Za-zÁÉÍÓÚáéíóúñÑ]+,\s*\d{1,2}\s+[A-Za-zÁÉÍÓÚáéíóúñÑ]+\s+\d{4})/i) ||
    textOnly.match(/Fecha\s*Valor\s*:?\s*([^\n]{5,60})/i);

  const fechaValor = fechaMatch ? fechaMatch[1].trim() : "";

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
