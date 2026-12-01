import { Field, Input, Select } from '../ui';

export type ShippingType = 'Ninguno' | 'Entrega' | 'Envío';

export interface ShippingForm {
    address: string;
    phone: string;
    courier: string;
    name: string;
    dni: string;
    city: string;
}

export const EMPTY_SHIPPING: ShippingForm = {
    address: '',
    phone: '',
    courier: '',
    name: '',
    dni: '',
    city: '',
};

const TYPE_LABELS: Record<ShippingType, string> = {
    Ninguno: 'En Persona',
    Entrega: 'Entrega a Domicilio',
    'Envío': 'Envío Local/Nacional',
};

interface Props {
    type: ShippingType;
    onTypeChange: (type: ShippingType) => void;
    value: ShippingForm;
    onChange: (value: ShippingForm) => void;
}

export default function SaleShippingFields({ type, onTypeChange, value, onChange }: Props) {
    const set = (patch: Partial<ShippingForm>) => onChange({ ...value, ...patch });

    return (
        <div className="space-y-4">
            <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Método de entrega
                </span>
                <div className="flex flex-wrap gap-3">
                    {(Object.keys(TYPE_LABELS) as ShippingType[]).map((t) => (
                        <label
                            key={t}
                            className={`flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 transition-colors ${
                                type === t
                                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                                    : 'border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <input
                                type="radio"
                                name="shipping_type"
                                value={t}
                                checked={type === t}
                                onChange={() => onTypeChange(t)}
                                className="text-primary-600 focus:ring-primary-500"
                            />
                            <span className="text-sm font-medium">{TYPE_LABELS[t]}</span>
                        </label>
                    ))}
                </div>
            </div>

            {type === 'Entrega' && (
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-primary-100 bg-primary-50/40 p-4 md:grid-cols-2">
                    <h4 className="text-sm font-bold text-slate-800 md:col-span-2">Detalles de entrega</h4>
                    <Field label="Dirección">
                        <Input
                            value={value.address}
                            onChange={(e) => set({ address: e.target.value })}
                            placeholder="Av. Principal y Secundaria..."
                        />
                    </Field>
                    <Field label="Celular">
                        <Input
                            value={value.phone}
                            onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })}
                            placeholder="0991234567"
                            maxLength={10}
                        />
                    </Field>
                </div>
            )}

            {type === 'Envío' && (
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 md:grid-cols-2">
                    <h4 className="text-sm font-bold text-slate-800 md:col-span-2">Detalles de envío</h4>
                    <div className="md:col-span-2">
                        <Field label="Servicio de envío" required>
                            <Select required value={value.courier} onChange={(e) => set({ courier: e.target.value })}>
                                <option value="">Selecciona un servicio...</option>
                                <option value="Servientrega">Servientrega</option>
                                <option value="Cooperativa">Cooperativa</option>
                                <option value="Otro">Otro</option>
                            </Select>
                        </Field>
                    </div>
                    <Field label="Nombre completo" required>
                        <Input required value={value.name} onChange={(e) => set({ name: e.target.value })} />
                    </Field>
                    <Field label="Cédula" required hint="10 dígitos">
                        <Input
                            required
                            value={value.dni}
                            onChange={(e) => set({ dni: e.target.value.replace(/\D/g, '') })}
                            maxLength={10}
                        />
                    </Field>
                    <Field label="Ciudad destino" required>
                        <Input required value={value.city} onChange={(e) => set({ city: e.target.value })} />
                    </Field>
                    <Field label="Celular" required>
                        <Input
                            required
                            value={value.phone}
                            onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '') })}
                            maxLength={10}
                        />
                    </Field>
                    <div className="md:col-span-2">
                        <Field label="Dirección exacta o agencia" required>
                            <Input required value={value.address} onChange={(e) => set({ address: e.target.value })} />
                        </Field>
                    </div>
                </div>
            )}
        </div>
    );
}
