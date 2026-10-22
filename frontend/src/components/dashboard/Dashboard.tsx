import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, ChartNoAxesCombined, Network, Plus, TriangleAlert } from 'lucide-react';
import { api } from '../../services/api';
import type { InventoryItem } from '../../types';
import { threshold, money } from '../../utils/formatters';
import { PageHeading } from '../common/PageHeading';
import { Metric } from '../common/Metric';
import { Empty } from '../common/Empty';
import { ChartSkeleton } from '../common/ChartSkeleton';
import { StockBadge } from '../common/StockBadge';

const PALETTE = ['#5677e9', '#39b9a2', '#f2a54b', '#9875e8', '#ed7191', '#51a4d6'];

export function Dashboard() {
    const [items, setItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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

    const categories = useMemo(
        () =>
            Object.entries(
                items.reduce<Record<string, number>>((o, i) => {
                    o[i.category] = (o[i.category] || 0) + 1;
                    return o;
                }, {})
            ).map(([name, value]) => ({ name, value })),
        [items]
    );

    const chart = useMemo(
        () =>
            Object.values(
                items.reduce<Record<string, { name: string; quantity: number }>>((o, i) => {
                    o[i.category] ??= { name: i.category, quantity: 0 };
                    o[i.category].quantity += i.quantity;
                    return o;
                }, {})
            ),
        [items]
    );

    const maxQty = useMemo(() => Math.max(...chart.map((c) => c.quantity), 1), [chart]);
    const totalCount = useMemo(() => categories.reduce((sum, c) => sum + c.value, 0) || 1, [categories]);
    const low = items.filter((i) => i.quantity <= threshold).length;

    return (
        <>
            <PageHeading
                eyebrow="INVENTORY OVERVIEW"
                title="Good morning"
                desc="A clear view of your inventory, all in one place."
                action={
                    <Link className="btn primary" to="/inventory">
                        <Plus size={17} /> Add inventory
                    </Link>
                }
            />
            {error && (
                <div className="alert error page-alert">
                    <TriangleAlert size={18} />
                    <span>{error}</span>
                    <button className="btn outline small" onClick={load}>
                        Retry
                    </button>
                </div>
            )}
            <div className="metrics-grid">
                <Metric
                    icon={<Boxes />}
                    label="Inventory items"
                    value={loading ? '—' : items.length}
                    caption="Distinct records"
                    tone="blue"
                />
                <Metric
                    icon={<ChartNoAxesCombined />}
                    label="Units in stock"
                    value={loading ? '—' : items.reduce((a, i) => a + i.quantity, 0).toLocaleString()}
                    caption="Across all inventory"
                    tone="violet"
                />
                <Metric
                    icon={<TriangleAlert />}
                    label="Low stock"
                    value={loading ? '—' : low}
                    caption={`Quantity ≤ ${threshold} units`}
                    tone="amber"
                />
                <Metric
                    icon={<Network />}
                    label="Categories"
                    value={loading ? '—' : categories.length}
                    caption="Inventory groupings"
                    tone="green"
                />
            </div>
            <div className="charts-grid">
                <section className="panel chart-panel">
                    <div className="panel-head">
                        <div>
                            <h3>Stock by category</h3>
                            <p>Units currently on hand</p>
                        </div>
                        <span className="live-label">
                            <i /> API-derived
                        </span>
                    </div>
                    {loading ? (
                        <ChartSkeleton />
                    ) : error ? (
                        <Empty message="Chart unavailable until inventory loads." />
                    ) : chart.length ? (
                        <div style={{ display: 'grid', gap: '12px', padding: '10px 4px' }}>
                            {chart.map((c) => {
                                const pct = Math.round((c.quantity / maxQty) * 100);
                                return (
                                    <div key={c.name} style={{ display: 'grid', gap: '5px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#647187' }}>
                                            <span style={{ fontWeight: 600 }}>{c.name}</span>
                                            <span><b>{c.quantity.toLocaleString()}</b> units</span>
                                        </div>
                                        <div style={{ height: '8px', background: '#edf2f8', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div
                                                style={{
                                                    height: '100%', width: `${pct}%`,
                                                    background: '#5476e8', borderRadius: '4px',
                                                    transition: 'width 0.3s ease',
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <Empty message="Inventory will appear here when you add your first item." />
                    )}
                </section>
                <section className="panel chart-panel">
                    <div className="panel-head">
                        <div>
                            <h3>Category mix</h3>
                            <p>Records by category</p>
                        </div>
                        <span className="subtle-icon">
                            <ChartNoAxesCombined size={17} />
                        </span>
                    </div>
                    {loading ? (
                        <ChartSkeleton />
                    ) : categories.length ? (
                        <div style={{ padding: '8px 4px' }}>
                            <div style={{ height: '14px', display: 'flex', borderRadius: '6px', overflow: 'hidden', marginBottom: '18px', background: '#edf2f8' }}>
                                {categories.map((c, i) => {
                                    const pct = (c.value / totalCount) * 100;
                                    return (
                                        <div
                                            key={c.name}
                                            style={{
                                                width: `${pct}%`,
                                                background: PALETTE[i % PALETTE.length],
                                            }}
                                            title={`${c.name}: ${c.value} (${pct.toFixed(0)}%)`}
                                        />
                                    );
                                })}
                            </div>
                            <div className="legend-list">
                                {categories.slice(0, 6).map((c, i) => (
                                    <div key={c.name}>
                                        <i style={{ background: PALETTE[i % PALETTE.length] }} />
                                        {c.name}
                                        <b>{c.value} ({Math.round((c.value / totalCount) * 100)}%)</b>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <Empty message="No category data yet." />
                    )}
                </section>
            </div>
            <section className="panel recent-panel">
                <div className="panel-head">
                    <div>
                        <h3>Inventory snapshot</h3>
                        <p>Recently added records from your API</p>
                    </div>
                    <Link className="text-link" to="/inventory">
                        View inventory <span>→</span>
                    </Link>
                </div>
                {loading ? (
                    <ChartSkeleton />
                ) : items.length ? (
                    <div className="table-scroll">
                        <table>
                            <thead>
                                <tr>
                                    <th>ITEM</th>
                                    <th>CATEGORY</th>
                                    <th>UNIT PRICE</th>
                                    <th>QUANTITY</th>
                                    <th>STOCK</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items
                                    .slice(-5)
                                    .reverse()
                                    .map((i) => (
                                        <tr key={i.id}>
                                            <td>
                                                <div className="item-cell">
                                                    <span className="item-icon">
                                                        <Boxes size={16} />
                                                    </span>
                                                    <b>{i.name}</b>
                                                </div>
                                            </td>
                                            <td>{i.category}</td>
                                            <td>{money(i.price)}</td>
                                            <td>{i.quantity}</td>
                                            <td>
                                                <StockBadge quantity={i.quantity} />
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <Empty message="No inventory yet. Create your first item to see it here." />
                )}
            </section>
        </>
    );
}
