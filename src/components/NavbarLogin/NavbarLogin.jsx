import { HiOutlineHome } from "react-icons/hi";
import { Link } from "react-router-dom"

import "./styles.css"
function NavbarLogin() {
    return (
        <>
            <header className="App-header">
                <div className="div-header">
                    <Link to={"/"}><HiOutlineHome className='icon-home' /></Link>
                    <h1 className='logo-navbar'>TASK TRACKER</h1>
                </div>
            </header>
        </>
    );
}
export default NavbarLogin;