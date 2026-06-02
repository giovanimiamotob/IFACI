interface IBotao {
  nome: string;
  estilo: keyof typeof estilos;
  onClick: () => void;
  disabled?: boolean;
}

const estilos = {
  deletar: "bg-red-500 hover:bg-red-600 text-white font-medium",
  confirmar: "bg-emerald-500 hover:bg-emerald-600 text-white font-medium",
  primario: "bg-indigo-600 hover:bg-indigo-700 text-white font-medium",
  secundario: "bg-gray-200 hover:bg-gray-300 text-gray-900 font-medium",
  outline: "border border-indigo-600 text-indigo-600 hover:bg-indigo-50 font-medium"
};

export default function Botao({ nome, estilo, onClick, disabled }: IBotao) {
  const estiloAtivo = estilos[estilo];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2.5 rounded-lg transition duration-200 text-sm ${estiloAtivo} ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      {nome}
    </button>
  );
}