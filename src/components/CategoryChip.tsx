interface CategoryChipProps {
  icon: string;
  name: string;
  isActive?: boolean;
  onClick: () => void;
}

const CategoryChip = ({ icon, name, isActive, onClick }: CategoryChipProps) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-1 px-3 py-2 rounded-2xl min-w-[72px] transition-all duration-150 active:scale-95 ${
      isActive
        ? "bg-primary text-primary-foreground"
        : "bg-secondary text-foreground"
    }`}
  >
    <span className="text-2xl">{icon}</span>
    <span className="text-[10px] font-medium leading-tight text-center line-clamp-2">{name}</span>
  </button>
);

export default CategoryChip;
