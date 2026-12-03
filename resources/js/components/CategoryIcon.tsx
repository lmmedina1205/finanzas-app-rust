import {
    Baby,
    BookOpen,
    Briefcase,
    Bus,
    Car,
    Coffee,
    Coins,
    CreditCard,
    Dog,
    Dumbbell,
    Fuel,
    Gamepad2,
    Gift,
    GraduationCap,
    HeartPulse,
    House,
    Landmark,
    Music,
    PawPrint,
    PiggyBank,
    Pill,
    Plane,
    Scissors,
    Shirt,
    ShoppingCart,
    Smartphone,
    Sofa,
    Tag,
    Tv,
    Utensils,
    Wallet,
    Wifi,
    Wrench,
    Zap,
} from 'lucide-react';

export const icons = {
    tag: { label: 'Etiqueta', icon: Tag },
    utensils: { label: 'Comida', icon: Utensils },
    shopping_cart: { label: 'Mercado', icon: ShoppingCart },
    coffee: { label: 'Café', icon: Coffee },
    house: { label: 'Casa', icon: House },
    sofa: { label: 'Muebles', icon: Sofa },
    wrench: { label: 'Arreglos', icon: Wrench },
    zap: { label: 'Energía', icon: Zap },
    wifi: { label: 'Internet', icon: Wifi },
    smartphone: { label: 'Celular', icon: Smartphone },
    tv: { label: 'Televisión', icon: Tv },
    car: { label: 'Carro', icon: Car },
    bus: { label: 'Bus', icon: Bus },
    fuel: { label: 'Gasolina', icon: Fuel },
    plane: { label: 'Viajes', icon: Plane },
    heart_pulse: { label: 'Salud', icon: HeartPulse },
    pill: { label: 'Medicinas', icon: Pill },
    dumbbell: { label: 'Gimnasio', icon: Dumbbell },
    scissors: { label: 'Belleza', icon: Scissors },
    shirt: { label: 'Ropa', icon: Shirt },
    gamepad: { label: 'Juegos', icon: Gamepad2 },
    music: { label: 'Música', icon: Music },
    gift: { label: 'Regalos', icon: Gift },
    graduation_cap: { label: 'Estudio', icon: GraduationCap },
    book: { label: 'Libros', icon: BookOpen },
    baby: { label: 'Bebé', icon: Baby },
    paw: { label: 'Mascotas', icon: PawPrint },
    dog: { label: 'Perro', icon: Dog },
    wallet: { label: 'Billetera', icon: Wallet },
    coins: { label: 'Monedas', icon: Coins },
    briefcase: { label: 'Trabajo', icon: Briefcase },
    piggy_bank: { label: 'Ahorro', icon: PiggyBank },
    credit_card: { label: 'Tarjeta', icon: CreditCard },
    landmark: { label: 'Banco', icon: Landmark },
};

export type IconName = keyof typeof icons;

/** The category's icon in white on a circle of its colour. */
export default function CategoryIcon({
    icon,
    color,
    className = 'size-8',
}: {
    icon: string;
    color: string;
    className?: string;
}) {
    const Icon = icons[icon as IconName]?.icon ?? Tag;

    return (
        <span
            aria-hidden
            className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
            style={{ background: color }}
        >
            <Icon className="size-[55%]! text-white!" />
        </span>
    );
}
