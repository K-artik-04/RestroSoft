'use client';

import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { DishThumb, Modal, VegDot } from '@/components/ui/Common';
import { useRestro } from '@/context/RestroContext';
import { money } from '@/lib/billing';
import { CAT_HUE } from '@/lib/constants';
import type { RecipeIngredient } from '@/types/restro';

function compressImage(
  file: File,
  maxW: number,
  maxH: number
): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas
          .getContext('2d')
          ?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.74));
      };
      img.onerror = () => resolve('');
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

interface DishFormState {
  id?: string;
  name: string;
  cat: string;
  newCat: string;
  price: string;
  tax: string;
  veg: '1' | '0';
  emoji: string;
  desc: string;
  photo: string;
  recipe: RecipeIngredient[];
}

export function MenuView() {
  const {
    data,
    toast,
    toggleDishAvailable,
    saveDish,
    deleteDish,
    importMenuCsv,
  } = useRestro();

  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [foodType, setFoodType] = useState<'All' | 'Veg' | 'Non-veg'>('All');
  const [form, setForm] = useState<DishFormState | null>(null);

  const categories = useMemo(() => {
    const list: string[] = [];
    data.menu.forEach((m) => {
      if (!list.includes(m.cat)) list.push(m.cat);
    });
    return list;
  }, [data.menu]);

  const catOptions = useMemo(
    () => Array.from(new Set([...categories, ...Object.keys(CAT_HUE)])),
    [categories]
  );

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.menu.filter(
      (m) =>
        (cat === 'All' || m.cat === cat) &&
        (foodType === 'All' ||
          (foodType === 'Veg' ? m.veg !== false : m.veg === false)) &&
        (!q ||
          m.name.toLowerCase().includes(q) ||
          m.cat.toLowerCase().includes(q))
    );
  }, [cat, data.menu, foodType, query]);

  const openDishModal = (id?: string) => {
    const m = id ? data.menu.find((x) => x.id === id) : undefined;
    setForm({
      id: m?.id,
      name: m?.name || '',
      cat: m?.cat || catOptions[0] || 'Main Course',
      newCat: '',
      price: m ? String(m.price) : '',
      tax: String(m?.tax ?? data.settings.defaultTax),
      veg: m?.veg === false ? '0' : '1',
      emoji: m?.emoji || '',
      desc: m?.desc || '',
      photo: m?.photo || '',
      recipe: m?.recipe ? m.recipe.map((r) => ({ ...r })) : [],
    });
  };

  const handleSave = () => {
    if (!form) return;
    if (!form.name.trim()) {
      toast('Dish name is required');
      return;
    }
    const price = Number(form.price);
    if (!(price > 0)) {
      toast('Enter a price above zero');
      return;
    }
    const finalCat =
      form.cat === '__new' ? form.newCat.trim() : form.cat.trim();
    if (!finalCat) {
      toast('Enter the new category name');
      return;
    }
    saveDish(
      {
        name: form.name.trim(),
        cat: finalCat,
        price,
        tax: Number(form.tax) || 0,
        veg: form.veg === '1',
        emoji: form.emoji.trim(),
        desc: form.desc.trim(),
        photo: form.photo,
        recipe: form.recipe.filter((r) => r.inv && r.qty > 0),
      },
      form.id
    );
    setForm(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Food menu</h2>
          <p className="text-xs text-muted">
            {data.menu.length} dishes in {categories.length} categories. Changes
            show instantly in POS and on the guest QR menu.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-line bg-surface font-bold text-xs hover:border-accent cursor-pointer">
            <Upload className="w-4 h-4" />
            Import CSV
            <input
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const rd = new FileReader();
                rd.onload = () => {
                  const res = importMenuCsv(String(rd.result || ''));
                  if (res.error) toast(res.error);
                };
                rd.readAsText(f);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => openDishModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add dish
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface text-xs"
          />
        </div>
        <span className="text-[11px] text-muted">
          CSV columns: Name, Category, Price, GST, Veg (Y/N), Description
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(['All', 'Veg', 'Non-veg'] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={foodType === type}
              onClick={() => setFoodType(type)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                foodType === type
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-transparent shadow-md shadow-emerald-500/20'
                  : 'bg-surface border-line text-ink-2 hover:border-emerald-400/60'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['All', ...categories].map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={cat === c}
              onClick={() => setCat(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                cat === c
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-transparent shadow-md shadow-emerald-500/20'
                  : 'bg-surface border-line text-ink-2 hover:border-emerald-400/60'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {list.map((m) => (
          <article
            key={m.id}
            className={`group bg-surface border border-line rounded-3xl p-4 flex flex-col gap-3 shadow-sm hover:-translate-y-1 hover:shadow-xl hover:border-emerald-500/40 transition-all duration-150 ${
              m.available === false ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <DishThumb
                cat={m.cat}
                photo={m.photo}
                emoji={m.emoji}
                size="lg"
              />
              <div className="flex-1 min-w-0">
                <h4 className="flex items-center gap-1.5 font-bold text-sm">
                  <VegDot veg={m.veg} />
                  <span className="truncate">{m.name}</span>
                </h4>
                <div className="text-[11px] text-muted mt-0.5">
                  {m.cat} · GST {m.tax}%
                  {m.recipe.length > 0 && ` · ${m.recipe.length} ingredients`}
                </div>
                {m.desc && (
                  <p className="text-xs text-muted line-clamp-2 mt-1">
                    {m.desc}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line mt-auto">
              <b className="font-mono text-sm text-accent-ink">
                {money(m.price)}
              </b>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={m.available !== false}
                  onChange={(e) => toggleDishAvailable(m.id, e.target.checked)}
                  className="accent-accent w-4 h-4 cursor-pointer"
                />
                <span className="text-muted">
                  {m.available !== false ? 'Available' : 'Off'}
                </span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openDishModal(m.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl border border-line bg-surface-2 text-xs font-semibold hover:border-accent cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Delete "${m.name}" from the menu? Past bills keep their record.`
                    )
                  ) {
                    deleteDish(m.id);
                  }
                }}
                aria-label="Delete"
                className="w-8 h-8 rounded-xl border border-line bg-surface-2 text-bad hover:bg-bad-soft flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}

        {list.length === 0 && (
          <div className="col-span-full bg-surface border border-line rounded-2xl p-10 text-center text-xs text-muted">
            <b>
              {data.menu.length ? 'No dishes match these filters' : 'No dishes yet'}
            </b>
            <div className="mt-1">
              {data.menu.length
                ? 'Try another food type, category, or search.'
                : 'Add your first dish or import a CSV.'}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Dish Modal */}
      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? 'Edit dish' : 'Add dish'}
        width="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="px-3.5 py-2 rounded-xl border border-line bg-surface text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-accent text-on-accent text-xs font-bold cursor-pointer"
            >
              Save dish
            </button>
          </>
        }
      >
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Dish name *
                </span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                />
              </label>

              <div className="space-y-1.5">
                <label className="block">
                  <span className="block text-xs font-semibold text-muted mb-1">
                    Category *
                  </span>
                  <select
                    value={form.cat}
                    onChange={(e) => setForm({ ...form, cat: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                  >
                    {catOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__new">+ New category…</option>
                  </select>
                </label>
                {form.cat === '__new' && (
                  <input
                    value={form.newCat}
                    onChange={(e) =>
                      setForm({ ...form, newCat: e.target.value })
                    }
                    placeholder="New category name"
                    className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                  />
                )}
              </div>

              <label className="block">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Price (₹) *
                </span>
                <input
                  type="number"
                  min={0}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm font-mono"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-muted mb-1">
                  GST slab
                </span>
                <select
                  value={form.tax}
                  onChange={(e) => setForm({ ...form, tax: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                >
                  <option value="0">0%</option>
                  <option value="5">5% (restaurant)</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Food type
                </span>
                <select
                  value={form.veg}
                  onChange={(e) =>
                    setForm({ ...form, veg: e.target.value as '1' | '0' })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                >
                  <option value="1">Veg</option>
                  <option value="0">Non-veg</option>
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Icon (when no photo)
                </span>
                <input
                  value={form.emoji}
                  onChange={(e) => setForm({ ...form, emoji: e.target.value })}
                  placeholder="e.g. 🍛"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Description
                </span>
                <input
                  value={form.desc}
                  onChange={(e) => setForm({ ...form, desc: e.target.value })}
                  placeholder="Shown on the guest QR menu"
                  className="w-full px-3 py-2 rounded-xl border border-line bg-surface text-sm"
                />
              </label>

              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold text-muted mb-1">
                  Dish photo
                </span>
                <div className="flex items-center gap-3">
                  {form.photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.photo}
                      alt=""
                      className="w-14 h-14 rounded-xl object-cover border border-line"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await compressImage(f, 700, 520);
                      if (url) setForm({ ...form, photo: url });
                      else toast('Could not read that image');
                    }}
                    className="text-xs"
                  />
                  {form.photo && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, photo: '' })}
                      className="px-2.5 py-1 rounded-lg border border-line text-xs font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">
                    Recipe · stock used per plate
                  </div>
                  <p className="text-[11px] text-muted">
                    When a bill is settled, these quantities are deducted from
                    Inventory automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!data.inventory.length) {
                      toast('Add stock items in Inventory first');
                      return;
                    }
                    setForm({
                      ...form,
                      recipe: [
                        ...form.recipe,
                        { inv: data.inventory[0].id, qty: 0.1 },
                      ],
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-line bg-surface-2 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add ingredient
                </button>
              </div>

              {form.recipe.map((rec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={rec.inv}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recipe: form.recipe.map((r, i) =>
                          i === idx ? { ...r, inv: e.target.value } : r
                        ),
                      })
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-line bg-surface text-xs"
                  >
                    {data.inventory.map((iv) => (
                      <option key={iv.id} value={iv.id}>
                        {iv.name} ({iv.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={rec.qty}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        recipe: form.recipe.map((r, i) =>
                          i === idx
                            ? { ...r, qty: Number(e.target.value) || 0 }
                            : r
                        ),
                      })
                    }
                    className="w-24 px-3 py-2 rounded-xl border border-line bg-surface text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        recipe: form.recipe.filter((_, i) => i !== idx),
                      })
                    }
                    className="w-8 h-8 rounded-xl border border-line text-bad flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
