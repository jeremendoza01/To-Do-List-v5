import { HiOutlineMoon, HiOutlineSun } from "react-icons/hi";
import { useTheme } from "../../theme/useTheme";

function ThemeToggle() {
    const { isDark, toggleTheme } = useTheme();
    const label = isDark ? "Cambiar a modo claro" : "Cambiar a modo noche";

    return (
        <button
            type="button"
            className="navbar-icon-btn theme-toggle-btn"
            onClick={toggleTheme}
            aria-label={label}
            title={label}
        >
            {isDark ? <HiOutlineSun /> : <HiOutlineMoon />}
        </button>
    );
}

export default ThemeToggle;
