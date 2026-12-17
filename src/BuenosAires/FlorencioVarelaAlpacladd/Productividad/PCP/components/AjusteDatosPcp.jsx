import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Snackbar,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import SearchIcon from "@mui/icons-material/Search";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import dayjs from "dayjs";
import "dayjs/locale/es";

import {
  getBuscarRolloDeposito,
  getOrdenesGanttPorNumero,
  getStockRollosXOrden,
  getStockRollosXOrden2,
  putAjustePcp,
} from "../../../API/APIFunctions";
import {
  GetProdxOrden,
  GetTABLACODMAQUINAS,
  GetTABLAMAQUINAS,
  GetTABLAPROCESOS,
} from "../API/APIFunctions";
import {
  dialogTitleSx,
  fieldSx,
  pcpCardSx,
  primaryBtnSx,
  secondaryBtnSx,
  sectionMutedSx,
  sectionTitleSx,
} from "./pcpUiStyles";

/** Acceso de una sola persona hasta definir el usuario en el backend. */
const PASSWORD_AJUSTE = "Alpa2026#";
const SESSION_KEY = "fv_pcp_ajuste_datos_ok";
const AJUSTES_KEY = "fv_pcp_ajuste_datos_pendientes";

const ESTADOS_ROLLO = ["Stock", "Produccion", "Calidad", "Reservado", "Rechazado"];
const DESTINOS = ["piso", "deposito"];
const MAQUINAS_GIRO_LENTO = ["GL1", "GL2", "GL3", "GL4", "GL5", "GL6", "GL7"];

const ETIQUETAS_ROLLO = {
  estado: "Estado",
  largo: "Metros",
  kilos: "Kilos",
  numero_rack: "Rack",
  destino: "Destino",
  articulo: "Artículo",
  orden_lr: "Orden LR",
  secuencia_lr: "Secuencia",
  telar: "Telar",
};

const ETIQUETAS_LINEA = {
  maquina: "Máquina",
  maquina_proceso: "Proceso de máquina",
  proceso: "Proceso",
  articulo: "Artículo",
  metros: "Metros",
  metros_real: "Metros reales",
  horas_total: "Horas",
  color: "Color",
  hora_inicio: "Inicio",
  hora_fin: "Fin",
};

const tabSx = {
  fontFamily: "Poppins",
  fontWeight: 600,
  textTransform: "none",
  fontSize: "0.85rem",
  minHeight: 48,
  color: "#5B6B7A",
  "&.Mui-selected": { color: "#1976D2" },
};

function leerAjustes() {
  try {
    const raw = sessionStorage.getItem(AJUSTES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function unwrapRows(payload) {
  if (payload == null) return [];
  if (Array.isArray(payload)) {
    if (Array.isArray(payload[0])) return payload[0];
    return payload;
  }
  if (Array.isArray(payload?.data)) return unwrapRows(payload.data);
  if (Array.isArray(payload?.Dato)) return unwrapRows(payload.Dato);
  if (Array.isArray(payload?.Dato?.[0])) return payload.Dato[0];
  return [];
}

function texto(value) {
  if (value == null) return "";
  return String(value);
}

function comparable(value) {
  if (value == null) return "";
  if (dayjs.isDayjs(value)) return value.isValid() ? value.format("YYYY-MM-DD HH:mm") : "";
  return String(value).trim();
}

function mismoArticulo(a, b) {
  const izq = comparable(a).toUpperCase();
  const der = comparable(b).toUpperCase();
  return izq !== "" && izq === der;
}

function aDayjs(value) {
  if (!value) return null;
  if (dayjs.isDayjs(value)) return value.isValid() ? value : null;
  const textoFecha = String(value).replace("T", " ").replace("Z", "").slice(0, 16);
  const fecha = dayjs(textoFecha);
  return fecha.isValid() ? fecha : null;
}

function diffContraBase(base, actual, keys) {
  const cambios = {};
  keys.forEach((key) => {
    const antes = comparable(base?.[key]);
    const despues = comparable(actual?.[key]);
    if (antes !== despues) cambios[key] = despues;
  });
  return cambios;
}

function describirCambios(base, cambios, etiquetas) {
  return Object.entries(cambios).map(([key, despues]) => {
    const antes = comparable(base?.[key]) || "—";
    const label = etiquetas[key] || key;
    return `${label}: ${antes || "—"} → ${despues || "—"}`;
  });
}

function filasCatalogo(response) {
  if (Array.isArray(response?.Dato?.[0])) return response.Dato[0];
  if (Array.isArray(response?.Dato)) return response.Dato;
  return [];
}

function valoresDe(rows, keys) {
  const salida = [];
  rows.forEach((row) => {
    if (typeof row === "string") {
      salida.push(row);
      return;
    }
    keys.some((key) => {
      if (row?.[key] != null && String(row[key]).trim() !== "") {
        salida.push(String(row[key]));
        return true;
      }
      return false;
    });
  });
  return [...new Set(salida)];
}

function opcionesConActual(opciones, actual) {
  const lista = [...opciones];
  const valor = comparable(actual);
  if (valor && !lista.includes(valor)) lista.unshift(valor);
  return lista;
}

function colorEstado(estado) {
  const valor = String(estado || "").toLowerCase();
  if (valor === "stock") return { bg: "rgba(98,149,132,0.16)", color: "#3d6b5c" };
  if (valor === "produccion") return { bg: "rgba(25,118,210,0.12)", color: "#1976D2" };
  if (valor === "calidad") return { bg: "rgba(26,72,98,0.12)", color: "#1A4862" };
  if (valor === "rechazado") return { bg: "rgba(211,47,47,0.12)", color: "#c62828" };
  return { bg: "rgba(91,107,122,0.12)", color: "#5B6B7A" };
}

function normalizarRollo(row) {
  return {
    rollo: texto(row?.rollo ?? row?.Rollo),
    estado: texto(row?.estado ?? row?.Estado),
    largo: texto(row?.largo ?? row?.metros ?? row?.Metros),
    kilos: texto(row?.kilos ?? row?.peso),
    numero_rack: texto(row?.numero_rack ?? row?.rack ?? row?.Rack),
    destino: texto(row?.destino),
    articulo: texto(row?.articulo ?? row?.Articulo),
    orden_lr: texto(row?.orden_lr ?? row?.OrdenLR),
    secuencia_lr: texto(row?.secuencia_lr ?? row?.secuencia ?? row?.Secuencia),
    telar: texto(row?.telar),
    fecha_registro: texto(row?.fecha_registro ?? row?.FechaRegistro),
  };
}

function normalizarLinea(row, index) {
  return {
    id: row?.id ?? `linea-${index}`,
    orden: texto(row?.orden ?? row?.numero_orden),
    articulo: texto(row?.articulo),
    maquina: texto(row?.maquina),
    maquina_proceso: texto(row?.maquina_proceso ?? row?.maquinaProceso),
    proceso: texto(row?.proceso),
    metros: texto(row?.metros),
    metros_real: texto(row?.metros_real),
    horas_total: texto(row?.horas_total ?? row?.horasTotal),
    hora_inicio: row?.hora_inicio ?? row?.horaInicio ?? null,
    hora_fin: row?.hora_fin ?? row?.horaFin ?? null,
    color: texto(row?.color),
  };
}

function normalizarRolloOrden(row) {
  return {
    rollo: texto(row?.rollo ?? row?.Rollo),
    secuencia: texto(row?.secuencia_lr ?? row?.secuencia ?? row?.Secuencia),
    metros: texto(row?.rollo_metros ?? row?.largo ?? row?.metros ?? row?.Metros),
    estado: texto(row?.estado ?? row?.Estado),
    articulo: texto(row?.articulo ?? row?.Articulo),
    maquina: texto(row?.maquina),
    proceso: texto(row?.proceso),
    proceso_maquina: texto(row?.proceso_maquina ?? row?.maquina_proceso),
  };
}

function formularioLinea(linea, overlay) {
  const base = {
    maquina: linea.maquina,
    maquina_proceso: linea.maquina_proceso,
    proceso: linea.proceso,
    articulo: linea.articulo,
    metros: texto(linea.metros),
    metros_real: texto(linea.metros_real),
    horas_total: texto(linea.horas_total),
    color: linea.color,
    hora_inicio: aDayjs(linea.hora_inicio),
    hora_fin: aDayjs(linea.hora_fin),
  };
  const campos = overlay?.campos;
  if (!campos) return base;
  return {
    ...base,
    ...("maquina" in campos ? { maquina: campos.maquina } : {}),
    ...("maquina_proceso" in campos ? { maquina_proceso: campos.maquina_proceso } : {}),
    ...("proceso" in campos ? { proceso: campos.proceso } : {}),
    ...("articulo" in campos ? { articulo: campos.articulo } : {}),
    ...("metros" in campos ? { metros: campos.metros } : {}),
    ...("metros_real" in campos ? { metros_real: campos.metros_real } : {}),
    ...("horas_total" in campos ? { horas_total: campos.horas_total } : {}),
    ...("color" in campos ? { color: campos.color } : {}),
    ...("hora_inicio" in campos ? { hora_inicio: aDayjs(campos.hora_inicio) } : {}),
    ...("hora_fin" in campos ? { hora_fin: aDayjs(campos.hora_fin) } : {}),
  };
}

function Campo({ label, value, onChange, type = "text", opciones }) {
  if (Array.isArray(opciones) && opciones.length > 0) {
    const lista = opcionesConActual(opciones, value);
    return (
      <TextField
        select
        fullWidth
        size="small"
        label={label}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        sx={fieldSx}
      >
        <MenuItem value="">
          <em>Sin definir</em>
        </MenuItem>
        {lista.map((opcion) => (
          <MenuItem key={opcion} value={opcion}>
            {opcion}
          </MenuItem>
        ))}
      </TextField>
    );
  }

  return (
    <TextField
      fullWidth
      size="small"
      label={label}
      type={type}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      sx={fieldSx}
    />
  );
}

function ConfirmarDialog({ abierto, titulo, lineas, peligro, onCancel, onOk, guardando = false, nota = "Queda en esta sesión. Todavía no se escribe en la base." }) {
  return (
    <Dialog open={abierto} onClose={guardando ? undefined : onCancel} maxWidth="sm" fullWidth>
      <DialogTitle sx={dialogTitleSx}>{titulo}</DialogTitle>
      <DialogContent sx={{ pt: "20px !important" }}>
        {lineas.map((linea) => (
          <Typography key={linea} sx={{ fontFamily: "Poppins", fontSize: "0.9rem", mt: 0.75 }}>
            {linea}
          </Typography>
        ))}
        <Typography sx={{ ...sectionMutedSx, mt: 2, mb: 0 }}>
          {nota}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={onCancel} disabled={guardando} sx={secondaryBtnSx}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={onOk}
          disabled={guardando}
          sx={peligro ? { ...primaryBtnSx, background: "#8d2f2f", "&:hover": { background: "#6e2424" } } : primaryBtnSx}
        >
          {guardando ? "Guardando..." : "Confirmar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function AccesoAjuste({ onUnlock, onAviso }) {
  const [clave, setClave] = useState("");

  const entrar = () => {
    if (clave.trim() !== PASSWORD_AJUSTE) {
      onAviso("Contraseña incorrecta", "error");
      return;
    }
    sessionStorage.setItem(SESSION_KEY, "1");
    onUnlock();
  };

  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
      <Box sx={{ ...pcpCardSx, p: 3, width: "100%", maxWidth: 420 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
          <LockOutlinedIcon sx={{ color: "#1A4862" }} />
          <Typography sx={{ ...sectionTitleSx, mb: 0 }}>Ajuste de rollos y órdenes</Typography>
        </Box>
        <Typography sx={{ ...sectionMutedSx, mb: 2 }}>
          Módulo restringido. Solo puede usarlo la persona autorizada.
        </Typography>
        <TextField
          fullWidth
          size="small"
          type="password"
          label="Contraseña"
          value={clave}
          onChange={(event) => setClave(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") entrar();
          }}
          sx={{ ...fieldSx, mb: 2 }}
        />
        <Button fullWidth variant="contained" onClick={entrar} sx={primaryBtnSx}>
          Entrar
        </Button>
      </Box>
    </Box>
  );
}

function PanelRollos({ ajustes, aplicarAjuste, avisar }) {
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(false);
  const [base, setBase] = useState(null);
  const [form, setForm] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const overlayRollo = useMemo(
    () => (base
      ? [...ajustes].reverse().find((item) => item.tipo === "rollo" && item.rollo === base.rollo) || null
      : null),
    [ajustes, base]
  );

  useEffect(() => {
    if (!base) return;
    setForm(overlayRollo?.campos ? { ...base, ...overlayRollo.campos } : { ...base });
  }, [base, overlayRollo]);

  const setCampo = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const buscar = async () => {
    const numero = busqueda.trim();
    if (!numero) {
      avisar("Ingresá el número de rollo", "warning");
      return;
    }
    setCargando(true);
    try {
      const respuesta = await getBuscarRolloDeposito(numero);
      const filas = unwrapRows(respuesta?.data ?? respuesta);
      if (!filas.length) {
        setBase(null);
        setForm(null);
        avisar(`No se encontró el rollo ${numero}`, "warning");
        return;
      }
      const rolloBase = normalizarRollo(filas[0]);
      setBase(rolloBase);
    } catch (error) {
      console.error(error);
      avisar("No se pudo consultar el rollo", "error");
    } finally {
      setCargando(false);
    }
  };

  const cambios = useMemo(() => {
    if (!base || !form) return {};
    return diffContraBase(base, form, Object.keys(ETIQUETAS_ROLLO));
  }, [base, form]);

  const pedirGuardar = () => {
    if (!base) return;
    if (!Object.keys(cambios).length) {
      aplicarAjuste(null, (item) => item.tipo === "rollo" && item.rollo === base.rollo);
      avisar("El rollo quedó igual que en la base", "info");
      return;
    }
    setConfirm({
      titulo: `Preparar cambio del rollo ${base.rollo}`,
      lineas: describirCambios(base, cambios, ETIQUETAS_ROLLO),
    });
  };

  const confirmar = () => {
    aplicarAjuste(
      {
        tipo: "rollo",
        rollo: base.rollo,
        campos: cambios,
        resumen: `Rollo ${base.rollo}: ${describirCambios(base, cambios, ETIQUETAS_ROLLO).join(" · ")}`,
      },
      (item) => item.tipo === "rollo" && item.rollo === base.rollo
    );
    setConfirm(null);
    avisar("Cambio del rollo preparado", "success");
  };

  const tono = colorEstado(form?.estado || base?.estado);

  return (
    <Box>
      <Box sx={{ ...pcpCardSx, p: 2, mb: 2, display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
        <TextField
          size="small"
          label="Número de rollo"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") buscar();
          }}
          sx={{ ...fieldSx, minWidth: 220 }}
        />
        <Button variant="contained" startIcon={<SearchIcon />} onClick={buscar} disabled={cargando} sx={primaryBtnSx}>
          {cargando ? "Buscando..." : "Buscar"}
        </Button>
      </Box>

      {base && form && (
        <Box sx={{ ...pcpCardSx, p: 2.5 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, flexWrap: "wrap", mb: 2 }}>
            <Box>
              <Typography sx={{ ...sectionTitleSx, mb: 0.5 }}>Rollo {base.rollo}</Typography>
              <Typography sx={{ ...sectionMutedSx, mb: 0 }}>
                Artículo {base.articulo || "—"}
                {base.fecha_registro ? ` · Registro ${base.fecha_registro}` : ""}
              </Typography>
            </Box>
            <Chip
              label={`En base: ${base.estado || "sin estado"}`}
              sx={{ fontFamily: "Poppins", fontWeight: 600, backgroundColor: tono.bg, color: tono.color }}
            />
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" }, gap: 2 }}>
            <Campo label="Estado" value={form.estado} onChange={(value) => setCampo("estado", value)} opciones={ESTADOS_ROLLO} />
            <Campo label="Metros" type="number" value={form.largo} onChange={(value) => setCampo("largo", value)} />
            <Campo label="Kilos" type="number" value={form.kilos} onChange={(value) => setCampo("kilos", value)} />
            <Campo label="Rack" value={form.numero_rack} onChange={(value) => setCampo("numero_rack", value)} />
            <Campo label="Destino" value={form.destino} onChange={(value) => setCampo("destino", value)} opciones={DESTINOS} />
            <Campo label="Artículo" value={form.articulo} onChange={(value) => setCampo("articulo", value)} />
            <Campo label="Orden LR" value={form.orden_lr} onChange={(value) => setCampo("orden_lr", value)} />
            <Campo label="Secuencia" value={form.secuencia_lr} onChange={(value) => setCampo("secuencia_lr", value)} />
            <Campo label="Telar" value={form.telar} onChange={(value) => setCampo("telar", value)} />
          </Box>

          <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2.5 }}>
            <Button variant="contained" onClick={pedirGuardar} sx={primaryBtnSx}>
              Confirmar
            </Button>
          </Box>
        </Box>
      )}

      <ConfirmarDialog
        abierto={Boolean(confirm)}
        titulo={confirm?.titulo || ""}
        lineas={confirm?.lineas || []}
        onCancel={() => setConfirm(null)}
        onOk={confirmar}
      />
    </Box>
  );
}

function PanelOrdenes({ ajustes, aplicarAjuste, avisar, catalogos }) {
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [lineaId, setLineaId] = useState(null);
  const [nombre, setNombre] = useState("");
  const [form, setForm] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const idsEliminados = useMemo(
    () => new Set(
      ajustes
        .filter((item) => item.tipo === "eliminar-linea" && String(item.ordenOriginal) === String(resultado?.numero))
        .map((item) => String(item.lineaId))
    ),
    [ajustes, resultado]
  );
  const lineasVisibles = useMemo(
    () => (resultado?.lineas || []).filter((item) => !idsEliminados.has(String(item.id))),
    [resultado, idsEliminados]
  );
  const linea = lineasVisibles.find((item) => String(item.id) === String(lineaId)) || null;
  const overlayNombre = useMemo(
    () => [...ajustes].reverse().find(
      (item) => item.tipo === "orden-nombre" && String(item.ordenOriginal) === String(resultado?.numero)
    ) || null,
    [ajustes, resultado]
  );
  const overlayLinea = useMemo(
    () => [...ajustes].reverse().find(
      (item) => item.tipo === "linea" && String(item.lineaId) === String(lineaId)
    ) || null,
    [ajustes, lineaId]
  );

  useEffect(() => {
    if (!resultado) return;
    setNombre(overlayNombre?.nombre ?? resultado.lineas[0]?.orden ?? resultado.numero);
  }, [resultado, overlayNombre]);

  useEffect(() => {
    if (!resultado) return;
    if (lineasVisibles.some((item) => String(item.id) === String(lineaId))) return;
    setLineaId(lineasVisibles[0]?.id ?? null);
  }, [resultado, lineasVisibles, lineaId]);

  useEffect(() => {
    if (!resultado || lineaId == null) {
      setForm(null);
      return;
    }
    const actual = resultado.lineas.find((item) => String(item.id) === String(lineaId));
    if (!actual) {
      setForm(null);
      return;
    }
    setForm(formularioLinea(actual, overlayLinea));
  }, [resultado, lineaId, overlayLinea]);

  const buscar = async () => {
    const numero = busqueda.trim();
    if (!numero) {
      avisar("Ingresá el número de orden", "warning");
      return;
    }
    setCargando(true);
    try {
      let filas = [];
      try {
        const porNumero = await getOrdenesGanttPorNumero(numero);
        filas = unwrapRows(porNumero?.data ?? porNumero);
      } catch {
        filas = [];
      }
      if (!filas.length) {
        const produccion = await GetProdxOrden(numero);
        filas = unwrapRows(produccion?.Dato ?? produccion);
      }
      const lineas = filas.map(normalizarLinea).filter((item) => item.orden || item.maquina || item.articulo);
      let rollosRaw = [];
      try {
        rollosRaw = unwrapRows(await getStockRollosXOrden2(numero));
      } catch {
        rollosRaw = [];
      }
      if (!rollosRaw.length) {
        try {
          const respuesta = await getStockRollosXOrden(numero);
          rollosRaw = unwrapRows(respuesta?.data ?? respuesta);
        } catch {
          rollosRaw = [];
        }
      }
      const rollos = rollosRaw.map(normalizarRolloOrden).filter((item) => item.rollo);
      const sinArticulo = rollos.filter((item) => !comparable(item.articulo));
      if (sinArticulo.length) {
        const detalles = await Promise.all(sinArticulo.map(async (item) => {
          try {
            const respuesta = await getBuscarRolloDeposito(item.rollo);
            const filas = unwrapRows(respuesta?.data ?? respuesta);
            return filas[0] ? normalizarRollo(filas[0]) : null;
          } catch {
            return null;
          }
        }));
        const porRollo = new Map(
          detalles.filter(Boolean).map((item) => [String(item.rollo), item])
        );
        rollos.forEach((item) => {
          const extra = porRollo.get(String(item.rollo));
          if (!extra) return;
          if (!comparable(item.articulo)) item.articulo = extra.articulo;
          if (!comparable(item.estado)) item.estado = extra.estado;
          if (!comparable(item.secuencia)) item.secuencia = extra.secuencia_lr;
          if (!comparable(item.metros)) item.metros = extra.largo;
        });
      }
      if (!lineas.length && !rollos.length) {
        setResultado(null);
        setLineaId(null);
        avisar(`No se encontró la orden ${numero}`, "warning");
        return;
      }
      setResultado({ numero, lineas, rollos });
      setLineaId(lineas[0]?.id ?? null);
    } catch (error) {
      console.error(error);
      avisar("No se pudo consultar la orden", "error");
    } finally {
      setCargando(false);
    }
  };

  const nombreBase = resultado?.lineas[0]?.orden || resultado?.numero || "";
  const cambiosLinea = useMemo(() => {
    if (!linea || !form) return {};
    return diffContraBase(formularioLinea(linea, null), form, Object.keys(ETIQUETAS_LINEA));
  }, [linea, form]);

  const procesosMaquina = form?.maquina === "GIRO LENTO"
    ? MAQUINAS_GIRO_LENTO
    : catalogos.procesosMaquina;

  const pedirNombre = () => {
    if (!resultado) return;
    if (comparable(nombre) === comparable(nombreBase)) {
      aplicarAjuste(null, (item) => item.tipo === "orden-nombre" && String(item.ordenOriginal) === String(resultado.numero));
      avisar("El nombre quedó igual que en la base", "info");
      return;
    }
    setConfirm({
      tipo: "nombre",
      titulo: `Cambiar el nombre de la orden ${resultado.numero}`,
      lineas: [`Nombre: ${nombreBase || "—"} → ${nombre || "—"}`, "Aplica a todas las líneas de esta orden."],
    });
  };

  const pedirLinea = () => {
    if (!linea) return;
    if (!Object.keys(cambiosLinea).length) {
      aplicarAjuste(null, (item) => item.tipo === "linea" && String(item.lineaId) === String(linea.id));
      avisar("La línea quedó igual que en la base", "info");
      return;
    }
    setConfirm({
      tipo: "linea",
      titulo: `Preparar línea ${linea.id}`,
      lineas: describirCambios(formularioLinea(linea, null), cambiosLinea, ETIQUETAS_LINEA),
    });
  };

  const pedirEliminar = () => {
    if (!linea) return;
    setConfirm({
      tipo: "eliminar-linea",
      titulo: `Eliminar la suborden ${linea.id}`,
      lineas: [
        `Máquina ${linea.maquina || "—"} · ${linea.maquina_proceso || "—"} · ${linea.proceso || "—"}.`,
        `Artículo ${linea.articulo || "—"}.`,
        "Se borra solo este registro de programación.",
        "Los rollos de la orden siguen asignados.",
      ],
      peligro: true,
    });
  };

  const pedirQuitar = (rollo) => {
    setConfirm({
      tipo: "quitar",
      rollo,
      titulo: `Quitar rollo ${rollo.rollo}`,
      lineas: [
        `Se desasocia de la orden ${resultado.numero}.`,
        "El rollo sigue existiendo en el stock.",
      ],
      peligro: true,
    });
  };

  const confirmar = () => {
    if (!confirm || !resultado) return;
    if (confirm.tipo === "nombre") {
      aplicarAjuste(
        {
          tipo: "orden-nombre",
          ordenOriginal: resultado.numero,
          nombre: nombre.trim(),
          ids: resultado.lineas.map((item) => item.id),
          resumen: `Orden ${resultado.numero}: nombre ${nombreBase || "—"} → ${nombre.trim() || "—"}`,
        },
        (item) => item.tipo === "orden-nombre" && String(item.ordenOriginal) === String(resultado.numero)
      );
      avisar("Cambio de nombre preparado", "success");
    }
    if (confirm.tipo === "linea" && linea) {
      aplicarAjuste(
        {
          tipo: "linea",
          ordenOriginal: resultado.numero,
          lineaId: linea.id,
          campos: cambiosLinea,
          resumen: `Orden ${resultado.numero}, línea ${linea.id}: ${describirCambios(formularioLinea(linea, null), cambiosLinea, ETIQUETAS_LINEA).join(" · ")}`,
        },
        (item) => item.tipo === "linea" && String(item.lineaId) === String(linea.id)
      );
      avisar("Cambio de la línea preparado", "success");
    }
    if (confirm.tipo === "eliminar-linea" && linea) {
      aplicarAjuste(
        null,
        (item) => item.tipo === "linea" && String(item.lineaId) === String(linea.id)
      );
      aplicarAjuste(
        {
          tipo: "eliminar-linea",
          ordenOriginal: resultado.numero,
          lineaId: linea.id,
          resumen: `Eliminar suborden ${linea.id} de la orden ${resultado.numero} (${linea.articulo || "sin artículo"}, ${linea.maquina || "sin máquina"})`,
        },
        (item) => item.tipo === "eliminar-linea" && String(item.lineaId) === String(linea.id)
      );
      avisar("Eliminación de la suborden preparada", "success");
    }
    if (confirm.tipo === "quitar") {
      aplicarAjuste(
        {
          tipo: "quitar-rollo",
          orden: resultado.numero,
          rollo: confirm.rollo.rollo,
          metros: confirm.rollo.metros,
          resumen: `Quitar rollo ${confirm.rollo.rollo} de la orden ${resultado.numero}`,
        },
        (item) => item.tipo === "quitar-rollo" && String(item.orden) === String(resultado.numero) && String(item.rollo) === String(confirm.rollo.rollo)
      );
      avisar("Quita del rollo preparada", "success");
    }
    setConfirm(null);
  };

  const quitados = new Set(
    ajustes
      .filter((item) => item.tipo === "quitar-rollo" && String(item.orden) === String(resultado?.numero))
      .map((item) => String(item.rollo))
  );
  const rollosActivos = (resultado?.rollos || []).filter((item) => !quitados.has(String(item.rollo)));
  const rollosQuitados = (resultado?.rollos || []).filter((item) => quitados.has(String(item.rollo)));
  const rollosDeLinea = linea
    ? rollosActivos.filter((item) => mismoArticulo(item.articulo, linea.articulo))
    : [];
  const lineasPendientes = (resultado?.lineas || []).filter((item) => idsEliminados.has(String(item.id)));

  const setCampo = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
      <Box>
        <Box sx={{ ...pcpCardSx, p: 2, mb: 2, display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
          <TextField
            size="small"
            label="Número de orden"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") buscar();
            }}
            sx={{ ...fieldSx, minWidth: 220 }}
          />
          <Button variant="contained" startIcon={<SearchIcon />} onClick={buscar} disabled={cargando} sx={primaryBtnSx}>
            {cargando ? "Buscando..." : "Buscar"}
          </Button>
        </Box>

        {resultado && (
          <>
            <Box sx={{ ...pcpCardSx, p: 2.5, mb: 2 }}>
              <Typography sx={sectionTitleSx}>Orden {resultado.numero}</Typography>
              <Typography sx={sectionMutedSx}>
                {resultado.lineas.length
                  ? `${resultado.lineas.length} línea${resultado.lineas.length === 1 ? "" : "s"} de programación. El nombre es de toda la orden.`
                  : "No hay líneas de programación. Igual podés quitar rollos asignados."}
              </Typography>
              <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
                <TextField
                  size="small"
                  label="Nombre de la orden"
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  sx={{ ...fieldSx, minWidth: 240 }}
                />
                <Button variant="contained" onClick={pedirNombre} sx={primaryBtnSx}>
                  Confirmar
                </Button>
              </Box>
            </Box>

            {resultado.lineas.length > 0 && (
              <Box sx={{ ...pcpCardSx, p: 2, mb: 2 }}>
                <Typography sx={{ ...sectionTitleSx, px: 0.5 }}>Subórdenes</Typography>
                <Typography sx={sectionMutedSx}>
                  Cada suborden es un paso por máquina. Al elegir una, abajo solo aparecen los rollos de ese artículo.
                </Typography>
                <Box sx={{ overflowX: "auto" }}>
                  <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontFamily: "Poppins", fontSize: "0.82rem" }}>
                    <Box component="thead">
                      <Box component="tr" sx={{ "& th": { textAlign: "left", color: "#1A4862", fontWeight: 700, p: 1, backgroundColor: "rgba(26,72,98,0.08)" } }}>
                        {["Máquina", "Proc. máquina", "Proceso", "Metros", "Artículo"].map((col) => (
                          <Box component="th" key={col}>{col}</Box>
                        ))}
                      </Box>
                    </Box>
                    <Box component="tbody">
                      {lineasVisibles.map((item) => {
                        const activa = String(item.id) === String(lineaId);
                        return (
                          <Box
                            component="tr"
                            key={item.id}
                            onClick={() => setLineaId(item.id)}
                            sx={{
                              cursor: "pointer",
                              backgroundColor: activa ? "rgba(25,118,210,0.1)" : "transparent",
                              "& td": { p: 1, borderTop: "1px solid rgba(26,72,98,0.08)" },
                              "&:hover": { backgroundColor: activa ? "rgba(25,118,210,0.1)" : "rgba(26,72,98,0.04)" },
                            }}
                          >
                            <Box component="td">{item.maquina || "—"}</Box>
                            <Box component="td">{item.maquina_proceso || "—"}</Box>
                            <Box component="td">{item.proceso || "—"}</Box>
                            <Box component="td">{item.metros || "—"}</Box>
                            <Box component="td">{item.articulo || "—"}</Box>
                          </Box>
                        );
                      })}
                    </Box>
                  </Box>
                </Box>

                {form && (
                  <Box sx={{ mt: 2 }}>
                    <Typography sx={{ ...sectionMutedSx, mb: 1.5 }}>
                      Línea {linea?.id}. Metros, máquina y horarios se cambian en esta línea.
                    </Typography>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "1fr 1fr 1fr" }, gap: 2 }}>
                      <Campo label="Máquina" value={form.maquina} onChange={(value) => setCampo("maquina", value)} opciones={catalogos.maquinas} />
                      <Campo label="Proceso de máquina" value={form.maquina_proceso} onChange={(value) => setCampo("maquina_proceso", value)} opciones={procesosMaquina} />
                      <Campo label="Proceso" value={form.proceso} onChange={(value) => setCampo("proceso", value)} opciones={catalogos.procesos} />
                      <Campo label="Artículo" value={form.articulo} onChange={(value) => setCampo("articulo", value)} />
                      <Campo label="Metros" type="number" value={form.metros} onChange={(value) => setCampo("metros", value)} />
                      <Campo label="Metros reales" type="number" value={form.metros_real} onChange={(value) => setCampo("metros_real", value)} />
                      <Campo label="Horas" type="number" value={form.horas_total} onChange={(value) => setCampo("horas_total", value)} />
                      <Campo label="Color" value={form.color} onChange={(value) => setCampo("color", value)} opciones={catalogos.colores} />
                      <DateTimePicker
                        label="Inicio"
                        value={form.hora_inicio}
                        format="DD/MM/YYYY HH:mm"
                        onChange={(value) => setCampo("hora_inicio", value)}
                        slotProps={{ textField: { fullWidth: true, size: "small", sx: fieldSx } }}
                      />
                      <DateTimePicker
                        label="Fin"
                        value={form.hora_fin}
                        format="DD/MM/YYYY HH:mm"
                        onChange={(value) => setCampo("hora_fin", value)}
                        slotProps={{ textField: { fullWidth: true, size: "small", sx: fieldSx } }}
                      />
                    </Box>
                    <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5, mt: 2, flexWrap: "wrap" }}>
                      <Button variant="outlined" color="error" onClick={pedirEliminar} sx={{ fontFamily: "Poppins", textTransform: "none", borderRadius: "10px" }}>
                        Eliminar suborden
                      </Button>
                      <Button variant="contained" onClick={pedirLinea} sx={primaryBtnSx}>
                        Confirmar
                      </Button>
                    </Box>
                  </Box>
                )}
                {lineasPendientes.length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography sx={{ fontFamily: "Poppins", fontWeight: 600, fontSize: "0.85rem", mb: 1 }}>
                      Subórdenes pendientes de eliminar
                    </Typography>
                    {lineasPendientes.map((item) => (
                      <Chip
                        key={`e-${item.id}`}
                        label={`${item.articulo || "sin artículo"} · ${item.maquina || "sin máquina"}`}
                        onDelete={() => aplicarAjuste(
                          null,
                          (ajuste) => ajuste.tipo === "eliminar-linea" && String(ajuste.lineaId) === String(item.id)
                        )}
                        sx={{ mr: 1, mb: 1, fontFamily: "Poppins" }}
                      />
                    ))}
                  </Box>
                )}
              </Box>
            )}

            <Box sx={{ ...pcpCardSx, p: 2.5 }}>
              <Typography sx={sectionTitleSx}>
                {linea?.articulo ? `Rollos del artículo ${linea.articulo}` : "Rollos de la suborden"}
              </Typography>
              <Typography sx={sectionMutedSx}>
                {linea
                  ? "Solo los rollos de la orden que tienen el artículo de la suborden seleccionada. Quitar uno lo desasocia de la orden y no lo borra del stock."
                  : "Elegí una suborden para ver sus rollos."}
              </Typography>
              {linea && rollosDeLinea.length === 0 && (
                <Typography sx={{ fontFamily: "Poppins", color: "#5B6B7A", fontSize: "0.9rem" }}>
                  No hay rollos del artículo {linea.articulo || "de esta suborden"}.
                </Typography>
              )}
              <Box sx={{ display: "grid", gap: 1 }}>
                {rollosDeLinea.map((rollo, index) => (
                  <Box
                    key={`${rollo.rollo}-${index}`}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 1,
                      flexWrap: "wrap",
                      border: "1px solid rgba(26,72,98,0.08)",
                      borderRadius: "10px",
                      px: 1.5,
                      py: 1,
                    }}
                  >
                    <Typography sx={{ fontFamily: "Poppins", fontSize: "0.9rem" }}>
                      <b>{rollo.rollo}</b>
                      {rollo.secuencia ? ` · Sec ${rollo.secuencia}` : ""}
                      {rollo.metros ? ` · ${rollo.metros} m` : ""}
                      {rollo.articulo ? ` · ${rollo.articulo}` : ""}
                      {rollo.estado ? ` · ${rollo.estado}` : ""}
                      {rollo.maquina ? ` · Máq ${rollo.maquina}` : ""}
                      {rollo.proceso_maquina ? ` · ${rollo.proceso_maquina}` : ""}
                    </Typography>
                    <Button variant="outlined" color="error" onClick={() => pedirQuitar(rollo)} sx={{ fontFamily: "Poppins", textTransform: "none", borderRadius: "10px" }}>
                      Quitar
                    </Button>
                  </Box>
                ))}
              </Box>
              {rollosQuitados.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography sx={{ fontFamily: "Poppins", fontWeight: 600, fontSize: "0.85rem", mb: 1 }}>
                    Pendientes de quitar
                  </Typography>
                  {rollosQuitados.map((rollo) => (
                    <Chip
                      key={`q-${rollo.rollo}`}
                      label={`Rollo ${rollo.rollo}`}
                      onDelete={() => aplicarAjuste(
                        null,
                        (item) => item.tipo === "quitar-rollo" && String(item.orden) === String(resultado.numero) && String(item.rollo) === String(rollo.rollo)
                      )}
                      sx={{ mr: 1, mb: 1, fontFamily: "Poppins" }}
                    />
                  ))}
                </Box>
              )}
            </Box>
          </>
        )}

        <ConfirmarDialog
          abierto={Boolean(confirm)}
          titulo={confirm?.titulo || ""}
          lineas={confirm?.lineas || []}
          peligro={Boolean(confirm?.peligro)}
          onCancel={() => setConfirm(null)}
          onOk={confirmar}
        />
      </Box>
    </LocalizationProvider>
  );
}

export default function AjusteDatosPcp() {
  const [habilitado, setHabilitado] = useState(() => sessionStorage.getItem(SESSION_KEY) === "1");
  const [ajustes, setAjustes] = useState(leerAjustes);
  const [tab, setTab] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [pedirConfirmacion, setPedirConfirmacion] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [catalogos, setCatalogos] = useState({
    maquinas: [],
    procesosMaquina: [],
    procesos: [],
    colores: [],
  });

  useEffect(() => {
    sessionStorage.setItem(AJUSTES_KEY, JSON.stringify(ajustes));
  }, [ajustes]);

  useEffect(() => {
    if (!habilitado) return undefined;
    let vivo = true;
    const cargar = async () => {
      try {
        const [maquinas, procesosMaquina, procesos] = await Promise.all([
          GetTABLACODMAQUINAS(),
          GetTABLAMAQUINAS(),
          GetTABLAPROCESOS(),
        ]);
        if (!vivo) return;
        const listaProcesos = filasCatalogo(procesos);
        const lineaColor = listaProcesos.find((item) => item.proceso === "LINEA COLOR");
        const colores = lineaColor?.color ? String(lineaColor.color).split(",").map((item) => item.trim()).filter(Boolean) : [];
        setCatalogos({
          maquinas: valoresDe(filasCatalogo(maquinas), ["cod_maquina", "maquina"]),
          procesosMaquina: valoresDe(filasCatalogo(procesosMaquina), ["proceso", "maquina_proceso"]),
          procesos: valoresDe(listaProcesos, ["proceso"]),
          colores,
        });
      } catch (error) {
        console.error(error);
      }
    };
    cargar();
    return () => {
      vivo = false;
    };
  }, [habilitado]);

  const avisar = (textoAviso, tipo = "info") => setAviso({ texto: textoAviso, tipo });
  const haySinConfirmar = ajustes.some((item) => !item.confirmado);

  const confirmarAjustes = async () => {
    const pendientes = ajustes.filter((item) => !item.confirmado);
    if (!pendientes.length || guardando) return;
    setGuardando(true);
    try {
      await putAjustePcp(pendientes);
      setAjustes((prev) => prev.filter((item) => !pendientes.some((pendiente) => pendiente.id === item.id)));
      setPedirConfirmacion(false);
      avisar("Ajustes guardados en la base", "success");
    } catch (error) {
      const mensaje = error?.response?.data?.message || "No se pudieron guardar los ajustes";
      avisar(mensaje, "error");
    } finally {
      setGuardando(false);
    }
  };

  const aplicarAjuste = (ajuste, coincide) => {
    setAjustes((prev) => {
      const resto = prev.filter((item) => !coincide(item));
      if (!ajuste) return resto;
      return [
        ...resto,
        { ...ajuste, id: `${Date.now()}`, cuando: new Date().toISOString() },
      ];
    });
  };

  const cerrarAcceso = () => {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(AJUSTES_KEY);
    setAjustes([]);
    setHabilitado(false);
  };

  return (
    <Box>
      {!habilitado ? (
        <AccesoAjuste onUnlock={() => setHabilitado(true)} onAviso={avisar} />
      ) : (
        <>
          <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, alignItems: "flex-start", flexWrap: "wrap", mb: 2 }}>
            <Box>
              <Typography sx={{ ...sectionTitleSx, mb: 0.5 }}>Ajuste de rollos y órdenes</Typography>
              <Typography sx={{ ...sectionMutedSx, mb: 0 }}>
                Corregí estado, metros, kilos y rack de un rollo, o el nombre, los metros, las máquinas y los rollos de una orden.
              </Typography>
            </Box>
            <Button variant="outlined" onClick={cerrarAcceso} sx={secondaryBtnSx}>
              Cerrar acceso
            </Button>
          </Box>

          <Alert severity="info" sx={{ mb: 2, fontFamily: "Poppins", borderRadius: "12px" }}>
            Confirmá cada cambio y, al final, confirmá la lista para guardarlo en la base.
          </Alert>

          <Box sx={{ display: "flex", mb: 2 }}>
            <Box sx={{ ...pcpCardSx, overflow: "hidden", width: "fit-content" }}>
              <Tabs
                value={tab}
                onChange={(_event, value) => setTab(value)}
                sx={{ minHeight: 48, "& .MuiTabs-indicator": { backgroundColor: "#1976D2", height: 3 } }}
              >
                <Tab icon={<Inventory2OutlinedIcon />} iconPosition="start" label="Rollos" sx={tabSx} />
                <Tab icon={<AssignmentOutlinedIcon />} iconPosition="start" label="Órdenes" sx={tabSx} />
              </Tabs>
            </Box>
          </Box>

          {tab === 0 && <PanelRollos ajustes={ajustes} aplicarAjuste={aplicarAjuste} avisar={avisar} />}
          {tab === 1 && (
            <PanelOrdenes ajustes={ajustes} aplicarAjuste={aplicarAjuste} avisar={avisar} catalogos={catalogos} />
          )}

          <Box sx={{ ...pcpCardSx, p: 2.5, mt: 2 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 1 }}>
              <Typography sx={{ ...sectionTitleSx, mb: 0 }}>
                Preparados en esta sesión {ajustes.length ? `(${ajustes.length})` : ""}
              </Typography>
              <Button
                variant="contained"
                disabled={!haySinConfirmar || guardando}
                onClick={() => setPedirConfirmacion(true)}
                sx={primaryBtnSx}
              >
                Confirmar
              </Button>
            </Box>
            {ajustes.length === 0 && (
              <Typography sx={{ ...sectionMutedSx, mb: 0 }}>Todavía no hay ajustes preparados.</Typography>
            )}
            <Box sx={{ display: "grid", gap: 1 }}>
              {ajustes.map((item) => (
                <Box key={item.id} sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                  <Typography sx={{ fontFamily: "Poppins", fontSize: "0.85rem" }}>
                    {item.resumen}
                    <Box component="span" sx={{ color: "#5B6B7A" }}>
                      {item.cuando ? ` · ${dayjs(item.cuando).format("HH:mm")}` : ""}
                    </Box>
                    {item.confirmado ? " · Confirmado" : ""}
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => aplicarAjuste(null, (ajuste) => ajuste.id === item.id)}
                    sx={{ fontFamily: "Poppins", textTransform: "none" }}
                  >
                    Deshacer
                  </Button>
                </Box>
              ))}
            </Box>
          </Box>
          <ConfirmarDialog
            abierto={pedirConfirmacion}
            titulo="Confirmar ajustes"
            lineas={ajustes.filter((item) => !item.confirmado).map((item) => item.resumen)}
            onCancel={() => setPedirConfirmacion(false)}
            onOk={confirmarAjustes}
            guardando={guardando}
            nota="Se van a guardar en la base."
          />
        </>
      )}

      <Snackbar
        open={Boolean(aviso)}
        autoHideDuration={3500}
        onClose={() => setAviso(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={aviso?.tipo || "info"} onClose={() => setAviso(null)} sx={{ fontFamily: "Poppins" }}>
          {aviso?.texto}
        </Alert>
      </Snackbar>
    </Box>
  );
}
