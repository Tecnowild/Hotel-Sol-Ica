import { useState } from "react";
import { Link } from "react-router-dom";
import HotelLogo from "../components/HotelLogo";
import { registrarCuentaCliente } from "../services/authService";

const CAMPOS_INICIALES = {
    logeo: "",
    email: "",
    clave: "",
    confirmarClave: ""
};

const RegistroCliente = () => {
    const [valores, setValores] = useState(CAMPOS_INICIALES);
    const [error, setError] = useState("");
    const [guardando, setGuardando] = useState(false);
    const [registroCompleto, setRegistroCompleto] = useState(false);

    const cambiar = (event) => {
        const { name, value } = event.target;
        setValores((actuales) => ({ ...actuales, [name]: value }));
        setError("");
    };

    const enviar = async (event) => {
        event.preventDefault();
        setError("");

        if (valores.clave !== valores.confirmarClave) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        setGuardando(true);
        try {
            const { confirmarClave, ...datosRegistro } = valores;
            await registrarCuentaCliente(datosRegistro);
            setRegistroCompleto(true);
        } catch (errorRegistro) {
            setError(errorRegistro.message);
        } finally {
            setGuardando(false);
        }
    };

    const inputClass = "mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100";

    return (
        <main className="account-page min-h-screen px-4 py-8 sm:px-8">
            <section className="mx-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl sm:p-10">
                <div className="mb-7 flex items-center justify-between gap-4">
                    <HotelLogo />
                    <Link to="/login" className="text-sm font-semibold text-blue-800 hover:underline">
                        Volver al inicio de sesión
                    </Link>
                </div>

                {registroCompleto ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
                        <h1 className="text-xl font-bold">Cuenta de cliente creada</h1>
                        <p className="mt-2 text-sm leading-6">
                            Tu cuenta no tiene roles de acceso interno. Cuando envíes una solicitud de reserva,
                            podrás ingresar los datos de contacto del huésped.
                        </p>
                        <Link
                            to="/login"
                            className="mt-5 inline-flex rounded-lg bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-900"
                        >
                            Ir al inicio de sesión
                        </Link>
                    </div>
                ) : (
                    <>
                        <h1 className="font-['Playfair_Display'] text-3xl font-bold text-slate-900">
                            Crear cuenta de cliente
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            Regístrate con un usuario, correo y contraseña. Tus datos de huésped se solicitarán
                            al enviar una reserva.
                        </p>

                        {error && (
                            <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                {error}
                            </p>
                        )}

                        <form onSubmit={enviar} className="mt-6 grid gap-4">
                            <label className="text-sm font-medium text-slate-700">
                                Usuario *
                                <input
                                    name="logeo"
                                    value={valores.logeo}
                                    onChange={cambiar}
                                    minLength={3}
                                    maxLength={50}
                                    autoComplete="username"
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <label className="text-sm font-medium text-slate-700">
                                Correo electrónico *
                                <input
                                    name="email"
                                    type="email"
                                    value={valores.email}
                                    onChange={cambiar}
                                    autoComplete="email"
                                    maxLength={254}
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <label className="text-sm font-medium text-slate-700">
                                Contraseña *
                                <input
                                    name="clave"
                                    type="password"
                                    value={valores.clave}
                                    onChange={cambiar}
                                    minLength={10}
                                    maxLength={128}
                                    autoComplete="new-password"
                                    required
                                    className={inputClass}
                                />
                                <span className="mt-1 block text-xs font-normal text-slate-500">
                                    Usa entre 10 y 128 caracteres.
                                </span>
                            </label>
                            <label className="text-sm font-medium text-slate-700">
                                Confirmar contraseña *
                                <input
                                    name="confirmarClave"
                                    type="password"
                                    value={valores.confirmarClave}
                                    onChange={cambiar}
                                    minLength={10}
                                    maxLength={128}
                                    autoComplete="new-password"
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <button
                                type="submit"
                                disabled={guardando}
                                className="mt-2 rounded-xl bg-blue-800 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {guardando ? "Creando cuenta..." : "Crear cuenta"}
                            </button>
                        </form>
                    </>
                )}
            </section>
        </main>
    );
};

export default RegistroCliente;
