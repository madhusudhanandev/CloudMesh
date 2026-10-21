import { useEffect, useState } from 'react';
import { Boxes, Check, Eye, Pencil, Plus, RefreshCw, Search, Trash2, TriangleAlert } from 'lucide-react';
import { api } from '../../services/api';
import type { InventoryInput, InventoryItem } from '../../types';
import { money } from '../../utils/formatters';
import { PageHeading } from '../common/PageHeading';
import { StockBadge } from '../common/StockBadge';
import { ChartSkeleton } from '../common/ChartSkeleton';
import { Empty } from '../common/Empty';
import { ItemModal } from './ItemModal';

export function InventoryPage() {
    const [items, setItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('All categories');
    const [sort, setSort] = useState('name');
    const [page, setPage] = useState(1);
    const [modal, setModal] = useState<'create' | 'edit' | 'detail' | null>(null);
    const [selected, setSelected] = useState<InventoryItem | null>(null);
    const [notice, setNotice] = useState('');

    const pageSize = 8;

    const load = async () => {
        setLoading(true);
        setError('');
        try {
            setItems(await api.inventory());
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Unable to load inventory');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const categories = ['All categories', ...new Set(items.map((i) => i.category))];

    const filtered = items
        .filter(
            (i) =>
                (category === 'All categories' || i.category === category) &&
                `${i.name} ${i.category} ${i.id}`.toLowerCase().includes(query.toLowerCase())
        )
        .sort((a, b) =>
            sort === 'quantity'
                ? a.quantity - b.quantity
                : sort === 'price'
                    ? a.price - b.price
                    : a.name.localeCompare(b.name)
        );

    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const shown = filtered.slice((page - 1) * pageSize, page * pageSize);

    function announce(msg: string) {
        setNotice(msg);
        setTimeout(() => setNotice(''), 3500);
    }

    async function save(data: InventoryInput) {
        if (modal === 'edit' && selected) {
            await api.update(selected.id, data);
            announce('Inventory item updated.');
        } else {
            await api.create(data);
            announce('Inventory item created.');
        }
        setModal(null);
        await load();
    }

    async function del(item: InventoryItem) {
        if (!window.confirm(`Delete “${item.name}”? This cannot be undone.`)) return;
        try {
            await api.remove(item.id);
            announce('Inventory item deleted.');
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Delete failed');
        }
    }

    return (
        <>
            <PageHeading
                eyebrow="INVENTORY"
                title="Inventory"
                desc="Manage your items and stock levels."
                action={
                    <button
                        className="btn primary"
                        onClick={() => {
                            setSelected(null);
                            setModal('create');
                        }}
                    >
                        <Plus size={17} /> Add item
                    </button>
                }
            />
            {notice && (
                <div className="toast">
                    <Check size={17} />
                    {notice}
                </div>
            )}
            {error && (
                <div className="alert error page-alert">
                    <TriangleAlert size={18} />
                    <span>{error}</span>
                    <button className="btn outline small" onClick={load}>
                        Retry
                    </button>
                </div>
            )}
            <section className="panel inventory-panel">
                <div className="inventory-toolbar">
                    <div className="search-box">
                        <Search size={17} />
                        <input
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search items or categories…"
                        />
                    </div>
                    <select
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setPage(1);
                        }}
                    >
                        {categories.map((c) => (
                            <option key={c}>{c}</option>
                        ))}
                    </select>
                    <select value={sort} onChange={(e) => setSort(e.target.value)}>
                        <option value="name">Sort: Name</option>
                        <option value="quantity">Sort: Quantity</option>
                        <option value="price">Sort: Price</option>
                    </select>
                    <button className="btn outline small" onClick={load}>
                        <RefreshCw size={15} /> Refresh
                    </button>
                </div>
                {loading ? (
                    <ChartSkeleton />
                ) : shown.length ? (
                    <>
                        <div className="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th>ITEM</th>
                                        <th>CATEGORY</th>
                                        <th>PRICE</th>
                                        <th>QUANTITY</th>
                                        <th>STATUS</th>
                                        <th className="actions-col">ACTIONS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shown.map((i) => (
                                        <tr key={i.id}>
                                            <td>
                                                <div className="item-cell">
                                                    <span className="item-icon">
                                                        <Boxes size={16} />
                                                    </span>
                                                    <div>
                                                        <b>{i.name}</b>
                                                        <small>SKU-{String(i.id).padStart(4, '0')}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="category-chip">{i.category}</span>
                                            </td>
                                            <td>{money(i.price)}</td>
                                            <td>
                                                <b>{i.quantity}</b> <span className="muted">units</span>
                                            </td>
                                            <td>
                                                <StockBadge quantity={i.quantity} />
                                            </td>
                                            <td>
                                                <div className="row-actions">
                                                    <button
                                                        title="View details"
                                                        onClick={() => {
                                                            setSelected(i);
                                                            setModal('detail');
                                                        }}
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                    <button
                                                        title="Edit"
                                                        onClick={() => {
                                                            setSelected(i);
                                                            setModal('edit');
                                                        }}
                                                    >
                                                        <Pencil size={16} />
                                                    </button>
                                                    <button title="Delete" onClick={() => del(i)}>
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="table-footer">
                            <span>
                                Showing <b>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)}</b> of{' '}
                                <b>{filtered.length}</b> items
                            </span>
                            <div className="pagination">
                                <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                                    Previous
                                </button>
                                <span>
                                    Page {page} of {pages}
                                </span>
                                <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <Empty message={items.length ? 'No items match these filters.' : 'Your inventory is empty. Add an item to get started.'} />
                )}
            </section>
            {modal && <ItemModal mode={modal} item={selected} close={() => setModal(null)} save={save} />}
        </>
    );
}