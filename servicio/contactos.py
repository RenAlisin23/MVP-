"""Historial de contactos con clientes (SQLite en servicio/datos/contactos.db). No se borra ni se edita: solo se agrega."""
import sqlite3, threading
from contextlib import closing
from datetime import datetime
from pathlib import Path

CANALES = {"llamada", "whatsapp", "sms", "correo"}
RESULTADOS = {"no_contesto", "contesto", "interesado", "no_interesado", "cerrado"}
MAX_NOTA = 500

RUTA = Path(__file__).resolve().parent / "datos" / "contactos.db"
_candado = threading.Lock()


def _conexion(ruta=None):
    ruta = Path(ruta or RUTA)
    ruta.parent.mkdir(exist_ok=True)
    con = sqlite3.connect(ruta)
    con.row_factory = sqlite3.Row
    con.execute("""CREATE TABLE IF NOT EXISTS contactos (
        id INTEGER PRIMARY KEY AUTOINCREMENT, cliente TEXT NOT NULL, fecha TEXT NOT NULL,
        canal TEXT NOT NULL, resultado TEXT NOT NULL, nota TEXT NOT NULL DEFAULT '')""")
    con.execute("CREATE INDEX IF NOT EXISTS ix_cliente ON contactos (cliente)")
    return con


def registrar(cliente, canal, resultado, nota="", ruta=None):
    cliente, nota = str(cliente or "").strip(), str(nota or "").strip()
    if not cliente:
        raise ValueError("falta el cliente")
    if canal not in CANALES:
        raise ValueError(f"canal no válido: {canal}")
    if resultado not in RESULTADOS:
        raise ValueError(f"resultado no válido: {resultado}")
    if len(nota) > MAX_NOTA:
        raise ValueError(f"la nota supera {MAX_NOTA} caracteres")
    fecha = datetime.now().isoformat(timespec="seconds")
    with _candado, closing(_conexion(ruta)) as con, con:  # con: commit; closing: libera el archivo
        cur = con.execute("INSERT INTO contactos (cliente, fecha, canal, resultado, nota) VALUES (?, ?, ?, ?, ?)",
                          (cliente, fecha, canal, resultado, nota))
        return {"id": cur.lastrowid, "cliente": cliente, "fecha": fecha, "canal": canal, "resultado": resultado, "nota": nota}


def listar(ruta=None):
    with _candado, closing(_conexion(ruta)) as con:
        return [dict(f) for f in con.execute("SELECT * FROM contactos ORDER BY id")]


if __name__ == "__main__":  # autocomprobación con una base temporal
    import tempfile
    tmp = Path(tempfile.mkdtemp()) / "prueba.db"
    registrar("DL1", "llamada", "no_contesto", ruta=tmp)
    registrar("DL1", "whatsapp", "interesado", "pidió simulación a 24 meses", ruta=tmp)
    for malo in [("", "llamada", "contesto"), ("DL1", "fax", "contesto"), ("DL1", "sms", "quizas")]:
        try:
            registrar(*malo, ruta=tmp)
            raise AssertionError(f"aceptó {malo}")
        except ValueError:
            pass
    h = listar(tmp)
    tmp.unlink()  # falla en Windows si quedó una conexión abierta
    assert [r["resultado"] for r in h] == ["no_contesto", "interesado"], h
    print("ok", len(h), "registros")
