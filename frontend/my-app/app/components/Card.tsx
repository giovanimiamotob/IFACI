interface ICard {
  title?: string;
  size?: "sm" | "md" | "lg" | "full";
  style?: "primary" | "secondary" | "neutral";
  children?: React.ReactNode;
}

const tamanhos = {
  sm: "w-full sm:w-64",
  md: "w-full sm:w-96",
  lg: "w-full",
  full: "w-full"
} as const;

const estilos = {
  primary: "bg-white border border-gray-200 hover:shadow-md",
  secondary: "bg-gradient-to-br from-indigo-50 to-blue-50 border border-indigo-200",
  neutral: "bg-gray-50 border border-gray-200"
} as const;

export default function Card({ title, size = "md", style = "primary", children }: ICard) {
  const tamanhoAtivo = tamanhos[size];
  const estiloAtivo = estilos[style];

  return (
    <div className={`rounded-xl p-6 transition duration-200 ${tamanhoAtivo} ${estiloAtivo}`}>
      {title && <h2 className="text-lg font-semibold text-gray-900 mb-4">{title}</h2>}
      <div className="space-y-4">{children}</div>
    </div>
  );
}
