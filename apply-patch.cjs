const fs = require("fs");

const SUCCESS_MARKER = "/* L5_SUCCESS_V3 */";
const SUCCESS_END = '}) : v.jsxs("div",{className:"h-full flex flex-col"';

function applyPatch(filepath) {
  if (!fs.existsSync(filepath)) {
    console.log(`File not found: ${filepath}`);
    return false;
  }

  console.log(`\n=== Patching ${filepath} ===`);
  let content = fs.readFileSync(filepath, "utf8");

  const dbFunctions = fs.readFileSync("./database-functions.txt", "utf8");
  const newR5 = fs.readFileSync("./new-r5.txt", "utf8");
  const orderSuccess = fs.readFileSync("./l5-order-success.txt", "utf8");

  if (!content.includes("Dual Storage GSE Engine")) {
    const dbStartMarker = "(function(){";
    const targetMark = "const i=document.createElement";
    const injectionPoint = content.indexOf(dbStartMarker);
    const restIndex = content.indexOf(targetMark, injectionPoint);
    if (injectionPoint !== -1 && restIndex !== -1) {
      content =
        content.slice(0, injectionPoint + dbStartMarker.length) +
        "\n" +
        dbFunctions +
        "\n" +
        content.slice(restIndex);
      console.log("Injected DB functions.");
    }
  }

  const r5AlreadyPatched = content.includes("R5=({products:_t_initial,onClose:i})=>");
  if (!r5AlreadyPatched) {
    const startPatterns = [
      "R5=({products:_t_initial,onClose:i})=>",
      "R5=({products:t,onClose:i})=>",
      'R5=({products:t,setProducts:setProductsState,onClose:i})=>',
    ];
    let startIdx = -1;
    for (const pat of startPatterns) {
      startIdx = content.indexOf(pat);
      if (startIdx !== -1) break;
    }
    const endPattern = ",_5={en:{translation:";
    const endIdx = content.indexOf(endPattern, startIdx);
    if (startIdx !== -1 && endIdx !== -1) {
      content = content.slice(0, startIdx) + newR5 + content.slice(endIdx);
      console.log("Patched R5 admin component.");
    }
  } else {
    console.log("R5 already patched.");
  }

  const l5Idx = content.indexOf("L5=({isOpen:t,onClose:i");
  if (l5Idx === -1) {
    console.error("L5 component not found.");
    fs.writeFileSync(filepath, content, "utf8");
    return false;
  }

  const successStart = content.indexOf("c ? v.jsxs(ye.div,", l5Idx);
  const successEnd = content.indexOf(SUCCESS_END, successStart);

  if (successStart !== -1 && successEnd !== -1) {
    if (content.includes(SUCCESS_MARKER)) {
      const markerPos = content.indexOf(SUCCESS_MARKER, successStart);
      if (markerPos !== -1 && markerPos < successEnd + 200) {
        console.log("Order success view already at V3.");
      } else {
        content =
          content.slice(0, successStart) +
          orderSuccess +
          content.slice(successEnd + SUCCESS_END.length);
        console.log("Updated order success view to V3.");
      }
    } else {
      content =
        content.slice(0, successStart) +
        orderSuccess +
        content.slice(successEnd + SUCCESS_END.length);
      console.log("Applied order success view V3.");
    }
  } else {
    console.error("Could not locate L5 success view boundaries.");
  }

  fs.writeFileSync(filepath, content, "utf8");
  console.log(`Saved ${filepath}`);
  return true;
}

applyPatch("index.html");
if (fs.existsSync("src/fetched-embed.html")) {
  applyPatch("src/fetched-embed.html");
}
