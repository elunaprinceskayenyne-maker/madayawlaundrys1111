const $ = id => document.getElementById(id);
const body = document.querySelector("tbody");
const form = $("itemForm");
let items = [], editId = null, lowOnly = false, dir = 1, key = "name";

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const peso = n => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function toast(message) {
  const t = $("toast");
  t.hidden = true;
  void t.offsetWidth; // restarts the animation
  t.textContent = message;
  t.hidden = false;
}

// Shows the error or success message, then reloads the list
async function done(result, message) {
  toast(result.error ? "Error: " + result.error.message : message);
  await load();
  return !result.error;
}

async function load() {
  const { data, error } = await db.from("items").select("*, categories(category_name)");
  if (error) return toast("Error: " + error.message);
  items = data.map(i => ({ ...i, name: i.item_name, category: i.categories.category_name, qty: i.quantity }));
  $("count").textContent = items.length;
  $("lowCount").textContent = items.filter(i => i.qty <= 5).length;
  $("value").textContent = peso(items.reduce((sum, i) => sum + i.qty * i.price, 0));
  render();
}

function render() {
  const text = $("search").value.toLowerCase();
  const shown = items
    .filter(i => i.name.toLowerCase().includes(text)
      && (!$("cat").value || i.category === $("cat").value)
      && (!lowOnly || i.qty <= 5))
    .sort((a, z) => dir * String(a[key]).localeCompare(String(z[key]), undefined, { numeric: true }));
  body.innerHTML = shown.map(i => `
    <tr>
      <td><strong>${esc(i.name)}</strong></td>
      <td>${esc(i.category)}</td>
      <td>
        <span class="stepper">
          <button data-act="minus" data-id="${i.item_id}" aria-label="Remove one">−</button>
          <span>${i.qty}</span>
          <button data-act="plus" data-id="${i.item_id}" aria-label="Add one">+</button>
        </span>
        ${i.qty <= 5 ? "<em>Low stock</em>" : ""}
      </td>
      <td>${peso(i.price)}</td>
      <td class="actions">
        <a href="#" data-act="edit" data-id="${i.item_id}">Edit</a>
        <button class="del" data-act="delete" data-id="${i.item_id}">Delete</button>
      </td>
    </tr>`).join("");
  $("empty").hidden = shown.length > 0;
  $("low").setAttribute("aria-pressed", lowOnly);
}

function setEdit(item) {
  editId = item ? item.item_id : null;
  form.reset();
  if (item) for (const f of ["item_name", "category_id", "quantity", "price"]) form[f].value = item[f];
  $("formTitle").textContent = item ? "Update Item" : "Add Item";
  $("save").textContent = item ? "Update" : "Add";
  $("cancel").hidden = !item;
}

form.onsubmit = async ev => {
  ev.preventDefault();
  const row = Object.fromEntries(new FormData(form));
  $("save").disabled = true;
  const result = editId
    ? await db.from("items").update(row).eq("item_id", editId)
    : await db.from("items").insert(row);
  if (await done(result, editId ? "Item updated" : "Item added")) setEdit(null);
  $("save").disabled = false;
};

body.onclick = async ev => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  ev.preventDefault();
  const item = items.find(i => i.item_id == el.dataset.id);
  const act = el.dataset.act;
  if (act === "edit") {
    setEdit(item);
    form.scrollIntoView({ behavior: "smooth" });
  } else if (act === "delete") {
    const box = $("confirm");
    $("what").textContent = item.name;
    box.returnValue = "";
    box.onclose = async () => {
      if (box.returnValue === "delete")
        done(await db.from("items").delete().eq("item_id", item.item_id), "Item deleted");
    };
    box.showModal();
  } else {
    done(await db.rpc("adjust_quantity", { p_id: item.item_id, p_delta: act === "plus" ? 1 : -1 }), "Quantity updated");
  }
};

$("cancel").onclick = ev => { ev.preventDefault(); setEdit(null); };
$("search").oninput = $("cat").onchange = render;
$("low").onclick = () => { lowOnly = !lowOnly; render(); };
$("all").onclick = () => { lowOnly = false; $("search").value = $("cat").value = ""; render(); };
document.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => {
  dir = key === b.dataset.sort ? -dir : 1;
  key = b.dataset.sort;
  render();
});
$("logout").onclick = async ev => {
  ev.preventDefault();
  await db.auth.signOut();
  location.href = "login.html";
};

(async () => {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return location.replace("login.html");
  $("user").textContent = session.user.email.split("@")[0];
  const { data, error } = await db.from("categories").select().order("category_name");
  if (error) return toast("Error: " + error.message);
  for (const c of data) {
    form.category_id.add(new Option(c.category_name, c.category_id));
    $("cat").add(new Option(c.category_name));
  }
  load();
})();
