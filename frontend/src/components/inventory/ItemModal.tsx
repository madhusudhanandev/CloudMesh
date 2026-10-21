import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { InventoryInput, InventoryItem } from '../../types';
import { money } from '../../utils/formatters';
import { Field } from '../common/Field';
import { StockBadge } from '../common/StockBadge';

interface ItemModalProps {
    mode: 'create' | 'edit' | 'detail';
    item: InventoryItem | null;
    close: () => void;
    save: (d: InventoryInput) => Promise<void>;
}

export function ItemModal({ mode, item, close, save }: ItemModalProps) {
    const [name, setN] = useState(item?.name || '');
    const [category, setC] = useState(item?.category || '');
    const [price, setP] = useState(item?.price.toString() || '');
    const [quantity, setQ] = useState(item?.quantity.toString() || '');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const detail = mode === 'detail';

    async function submit(e: FormEvent) {
        e.preventDefault();
        const p = Number(price);
        const q = Number(quantity);

        if (!name.trim() || !category.trim()) {
            setError('Name and category are required.');
            return;
        }
        if (!(p > 0)) {
            setError('Price must be greater than zero.');
            return;
        }
        if (!Number.isInteger(q) || q < 0) {
            setError('Quantity must be a nonnegative whole number.');
            return;
        }

        setBusy(true);
        try {
            await save({ name: name.trim(), category: category.trim(), price: p, quantity: q });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not save item');
        } finally {
            setBusy(false);
        }
    }

    return (
        <div
            className="modal-overlay"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) close();
            }}
        >
            <div className="modal">
                <div className="modal-head">
                    <div>
                        <span className="eyebrow">
                            {detail ? 'ITEM DETAILS' : mode === 'edit' ? 'UPDATE RECORD' : 'NEW RECORD'}
                        </span>
                        <h2>{detail ? 'Inventory details' : mode === 'edit' ? 'Edit item' : 'Add inventory item'}</h2>
                    </div>
                    <button className="icon-btn" onClick={close}>
                        <X />
                    </button>
                </div>
                {error && <div className="alert error">{error}</div>}
                {detail ? (
                    <div className="detail-list">
                        <div>
                            <span>Item name</span>
                            <b>{item?.name}</b>
                        </div>
                        <div>
                            <span>Category</span>
                            <b>{item?.category}</b>
                        </div>
                        <div>
                            <span>Unit price</span>
                            <b>{money(item?.price || 0)}</b>
                        </div>
                        <div>
                            <span>Quantity</span>
                            <b>{item?.quantity} units</b>
                        </div>
                        <div>
                            <span>Stock status</span>
                            <StockBadge quantity={item?.quantity || 0} />
                        </div>
                        <div>
                            <span>Record ID</span>
                            <b>#{item?.id}</b>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={submit}>
                        <Field label="Item name" value={name} onChange={setN} placeholder="e.g. Compute node" />
                        <Field label="Category" value={category} onChange={setC} placeholder="e.g. Compute" />
                        <div className="form-row">
                            <Field label="Unit price (USD)" type="number" value={price} onChange={setP} placeholder="0.00" />
                            <Field label="Quantity" type="number" value={quantity} onChange={setQ} placeholder="0" />
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="btn outline" onClick={close}>
                                Cancel
                            </button>
                            <button className="btn primary" disabled={busy}>
                                {busy ? 'Saving…' : mode === 'edit' ? 'Save changes' : 'Create item'}
                            </button>
                        </div>
                    </form>
                )}
                {detail && (
                    <div className="modal-actions">
                        <button className="btn outline" onClick={close}>
                            Close
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}