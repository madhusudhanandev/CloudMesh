interface FieldProps {
    label: string;
    type?: string;
    value: string;
    onChange: (s: string) => void;
    placeholder?: string;
    required?: boolean;
    autoComplete?: string;
}

export function Field({
    label,
    type = 'text',
    value,
    onChange,
    placeholder,
    required = true,
    autoComplete,
}: FieldProps) {
    return (
        <label className="field">
            <span>{label}</span>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                required={required}
                autoComplete={autoComplete}
            />
        </label>
    );
}