const list = document.querySelector("#flags");
const summary = document.querySelector("#summary");
const message = document.querySelector("#message");

// Text is only ever set with textContent. Vendor names and descriptions come
// from uploaded documents, so they must never be treated as HTML.
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(flag, label, decision) {
  const node = element("button", label, decision);
  node.addEventListener("click", () => decide(flag.id, decision));
  return node;
}

function card(flag) {
  const item = element("li");
  const sku = flag.sku ? ` (${flag.sku})` : "";
  item.append(
    element("strong", flag.type.replaceAll("_", " ") + sku),
    element("p", flag.basis),
    element(
      "small",
      `Invoice ${flag.invoiceNumber} from ${flag.vendor}, ${flag.poNumber}`,
    ),
  );
  if (flag.decision) {
    const when = new Date(flag.decidedAt).toLocaleString();
    item.append(
      element(
        "p",
        `${flag.decision} by ${flag.reviewer}, ${when}`,
        flag.decision,
      ),
    );
  } else {
    const actions = element("div");
    actions.append(
      button(flag, "Approve", "approved"),
      button(flag, "Reject", "rejected"),
    );
    item.append(actions);
  }
  return item;
}

async function load() {
  const response = await fetch("/flags");
  if (!response.ok) {
    message.textContent = "Could not load the flags";
    return;
  }
  const flags = await response.json();
  const count = (decision) =>
    flags.filter((f) => f.decision === decision).length;
  summary.textContent = `${count(null)} to review, ${count("approved")} approved, ${count("rejected")} rejected`;
  list.replaceChildren(...flags.map(card));
}

async function decide(id, decision) {
  const response = await fetch(`/flags/${id}/decision`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ decision }),
  });
  message.textContent = response.ok ? "" : (await response.json()).error;
  await load(); // show what the database now holds
}

load();
