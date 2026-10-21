import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, ChartNoAxesCombined, Network, Plus, TriangleAlert } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from 'recharts';
import { api } from '../../services/api';
import type { InventoryItem } from '../../types';
import { threshold, money } from '../../utils/formatters';
import { PageHeading } from '../common/PageHeading';
import { Metric } from '../common/Metric';
import { Empty } from '../common/Empty';
import { ChartSkeleton } from '../common/ChartSkeleton';
import { StockBadge } from '../common/StockBadge';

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
                        <ResponsiveContainer width="100%" height={246}>
                            <BarChart data={chart} margin={{ top: 12, right: 8, left: -18, bottom: 3 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8edf4" />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#7d8a9d' }} />
                                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#7d8a9d' }} />
                                <Tooltip cursor={{ fill: '#f4f7fb' }} />
                                <Bar dataKey="quantity" fill="#5476e8" radius={[5, 5, 0, 0]} maxBarSize={48} />
                            </BarChart>
                        </ResponsiveContainer>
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
                        <div className="donut-wrap">
                            <ResponsiveContainer width="100%" height={205}>
                                <PieChart>
                                    <Pie
                                        data={categories}
                                        dataKey="value"
                                        nameKey="name"
                                        innerRadius={58}
                                        outerRadius={83}
                                        paddingAngle={4}
                                    >
                                        <Cell fill="#5677e9" />
                                        <Cell fill="#39b9a2" />
                                        <Cell fill="#f2a54b" />
                                        <Cell fill="#9875e8" />
                                        <Cell fill="#ed7191" />
                                        <Cell fill="#51a4d6" />
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="legend-list">
                                {categories.slice(0, 5).map((c, i) => (
                                    <div key={c.name}>
                                        <i
                                            style={{
                                                background: ['#5677e9', '#39b9a2', '#f2a54b', '#9875e8', '#ed7191'][i % 5],
                                            }}
                                        />
                                        {c.name}
                                        <b>{c.value}</b>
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