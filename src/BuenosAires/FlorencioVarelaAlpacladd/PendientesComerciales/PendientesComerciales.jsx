import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Collapse,
  IconButton,
  InputAdornment,
  MenuItem,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from "@mui/material";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import SummarizeIcon from "@mui/icons-material/Summarize";
import FilterAltOffOutlined from "@mui/icons-material/FilterAltOffOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import CategoryOutlined from "@mui/icons-material/CategoryOutlined";
import PaletteOutlined from "@mui/icons-material/PaletteOutlined";
import UpdateOutlined from "@mui/icons-material/UpdateOutlined";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import HeaderYFooter from "../../../components/Plantilla/HeaderYFooter";
import CardAlpa from "../../../components/Plantilla/CardAlpa";
import routes from "../routesFValpa";
import { getPendientesComerciales } from "../API/APIFunctions";
import { loadCache, saveCache } from "./pendientesComercialesCache";
import { colors, gradients, typography } from "../../../styles/alpacladdFvDesignTokens";

const FILAS_POR_PAGINA = 25;
const INTERVALO_ACTUALIZACION_MS = 5 * 60 * 1000;

const numberFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const formatNumber = (value) => numberFormatter.format(Number(value) || 0);

const normalizar = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** "96103 JENA - SARGA 3/1 Z FLAME" -> "JENA - SARGA 3/1 Z FLAME" */
const descripcionSinCodigo = (row) => {
  const completo = String(row.PROD_COMPLETO ?? "").trim();
  const codigo = String(row.ARTCOD ?? "").trim();
  return completo.startsWith(codigo) ? completo.slice(codigo.length).trim() : completo;
};

const tieneStock = (row) => row.STOCK !== null && row.STOCK !== undefined;
const textoSecuencia = (row) => (tieneStock(row) ? row.SECUENCIA || "SIN SEC" : "");

const mapRows = (data) =>
  (data || []).map((row, indice) => ({
    ...row,
    id: `${row.ARTCOD}-${row.COLOR}-${row.DEPOSITO ?? ""}-${row.SECTOR ?? ""}-${row.TONO ?? ""}-${row.SECUENCIA ?? ""}-${indice}`,
  }));

/** Misma lógica de clasificación del backend, aplicada al stock total del grupo. */
const clasificarStock = (stock) => {
  if (stock === null || stock === undefined) return null;
  const metros = Number(stock);
  if (Number.isNaN(metros)) return null;
  if (metros >= 1000) return "MAS1000";
  if (metros >= 900) return "MAS900";
  if (metros >= 800) return "MAS800";
  if (metros >= 700) return "MAS700";
  if (metros >= 600) return "MAS600";
  if (metros >= 500) return "MAS500";
  return "MENOS500";
};

/** Columnas de la fila agrupada (artículo + color). */
const COLUMNAS = [
  { id: "expand", label: "", ordenable: false, width: 44 },
  { id: "ARTCOD", label: "Cód. artículo", ordenable: true },
  { id: "PROD_COMPLETO", label: "Descripción", ordenable: true },
  { id: "COLOR", label: "Color", ordenable: true },
  { id: "COLOR_DESCRP", label: "Descripción color", ordenable: true },
  { id: "CLASIFICACION", label: "Clasificación", ordenable: true },
  { id: "STOCK", label: "Stock", ordenable: true, align: "right" },
  { id: "TOTAL_PENDIENTE", label: "Pendiente", ordenable: true, align: "right" },
  { id: "DIFERENCIA", label: "Diferencia", ordenable: true, align: "right" },
];

const CAMPOS_NUMERICOS = ["STOCK", "TOTAL_PENDIENTE", "DIFERENCIA"];
const CAMPOS_DESCENDENTES_AL_INICIO = ["STOCK", "TOTAL_PENDIENTE", "DIFERENCIA"];

const FILTRO_SIN_STOCK = "__SIN_STOCK__";
const OPCIONES_DEPOSITO = ["TERMINA-ALPA", "CNT", "TER-RESER", "CRUDO-ALPA"];

/** Orden de menor a mayor stock para el filtro desde / hasta. */
const OPCIONES_CLASIFICACION = [
  "MENOS500",
  "MAS500",
  "MAS600",
  "MAS700",
  "MAS800",
  "MAS900",
  "MAS1000",
];
const INDICE_CLASIFICACION = Object.fromEntries(OPCIONES_CLASIFICACION.map((c, i) => [c, i]));

/** True si la clasificación de la línea entra en el rango desde–hasta (vacío = sin límite). */
const clasificacionEnRango = (clasificacion, desde, hasta) => {
  if (!desde && !hasta) return true;
  if (!clasificacion) return false;
  const indice = INDICE_CLASIFICACION[clasificacion];
  if (indice === undefined) return false;
  let iDesde = desde ? INDICE_CLASIFICACION[desde] : 0;
  let iHasta = hasta ? INDICE_CLASIFICACION[hasta] : OPCIONES_CLASIFICACION.length - 1;
  if (iDesde > iHasta) [iDesde, iHasta] = [iHasta, iDesde];
  return indice >= iDesde && indice <= iHasta;
};

const COLOR_DEPOSITO = {
  "TERMINA-ALPA": { fondo: "rgba(1, 114, 58, 0.10)", texto: "#01723a" },
  CNT: { fondo: "rgba(21, 101, 192, 0.10)", texto: "#1565c0" },
  "TER-RESER": { fondo: "rgba(237, 108, 2, 0.12)", texto: "#b85600" },
  "CRUDO-ALPA": { fondo: "rgba(110, 90, 70, 0.14)", texto: "#6b5640" },
};

const COLOR_CLASIFICACION = {
  MAS1000: { fondo: "rgba(1, 114, 58, 0.12)", texto: "#01723a" },
  MAS900: { fondo: "rgba(46, 125, 50, 0.12)", texto: "#2e7d32" },
  MAS800: { fondo: "rgba(21, 101, 192, 0.12)", texto: "#1565c0" },
  MAS700: { fondo: "rgba(2, 136, 209, 0.12)", texto: "#0277bd" },
  MAS600: { fondo: "rgba(237, 108, 2, 0.12)", texto: "#b85600" },
  MAS500: { fondo: "rgba(245, 124, 0, 0.14)", texto: "#e65100" },
  MENOS500: { fondo: "rgba(183, 28, 28, 0.10)", texto: "#b71c1c" },
};

const colorDiferencia = (valor) => {
  if (valor > 0) return "#01723a";
  if (valor < 0) return "#b71c1c";
  return colors.textMuted;
};

/** Texto de diferencia: verde = sobra stock, rojo = falta stock. */
const textoDiferencia = (valor) => {
  const n = Number(valor) || 0;
  if (n > 0) return `Sobra ${formatNumber(n)}`;
  if (n < 0) return `Falta ${formatNumber(Math.abs(n))}`;
  return "En cero";
};

const primaryBtnSx = {
  background: "linear-gradient(145deg, #2c4356, #1e2c3a)",
  fontFamily: "Poppins",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "10px",
  boxShadow: "none",
  "&:hover": { background: "#1A4862" },
};

const outlineBtnSx = {
  fontFamily: "Poppins",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "10px",
  color: "#01723a",
  borderColor: "#01723a",
  "&:hover": { borderColor: "#01723a", backgroundColor: "rgba(1, 114, 58, 0.06)" },
};

const filterFieldSx = {
  minWidth: { xs: "100%", sm: 220 },
  "& .MuiOutlinedInput-root": {
    borderRadius: "10px",
    fontFamily: typography.fontFamily,
    fontSize: "0.85rem",
    backgroundColor: "#fff",
  },
};

const headCellSx = {
  fontFamily: typography.fontFamily,
  fontSize: "0.7rem",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  color: colors.textMuted,
  borderBottom: `1px solid ${colors.borderSlate08}`,
  backgroundColor: "#fff",
  py: 1.5,
  whiteSpace: "nowrap",
};

const bodyCellSx = {
  fontFamily: typography.fontFamily,
  borderBottom: `1px solid ${colors.borderSlate08}`,
  py: 1.4,
  verticalAlign: "middle",
};

const cellaCompactaSx = {
  ...bodyCellSx,
  px: 1.25,
  py: 1,
  fontSize: "0.8rem",
  lineHeight: 1.3,
};

const sortLabelSx = {
  "&.Mui-active": { color: colors.brand },
  "& .MuiTableSortLabel-icon": { color: `${colors.brand} !important` },
};

const sinDato = (
  <Typography component="span" sx={{ color: colors.textMuted, opacity: 0.6 }}>
    —
  </Typography>
);

function Pill({ texto, fondo, colorTexto }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: 1,
        py: 0.25,
        borderRadius: "999px",
        fontSize: "0.7rem",
        fontWeight: 700,
        whiteSpace: "nowrap",
        backgroundColor: fondo ?? "rgba(0,0,0,0.06)",
        color: colorTexto ?? colors.textSlate,
      }}
    >
      {texto}
    </Box>
  );
}

function KpiCard({ label, value, descripcion, icono, destacada = false }) {
  const colorTexto = destacada ? colors.white : colors.brand;
  const colorSecundario = destacada ? "rgba(255, 255, 255, 0.75)" : colors.textMuted;

  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        flex: 1,
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: { xs: 2, md: 2.5 },
        borderRadius: "16px",
        border: destacada ? "1px solid transparent" : `1px solid ${colors.borderCard}`,
        background: destacada ? gradients.kpiHeader : colors.white,
        boxShadow: destacada
          ? "0 10px 24px rgba(26, 72, 98, 0.28)"
          : "0 2px 10px rgba(26, 72, 98, 0.08)",
        transition: "transform 0.2s ease, box-shadow 0.2s ease",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: destacada
            ? "0 14px 28px rgba(26, 72, 98, 0.34)"
            : "0 8px 20px rgba(26, 72, 98, 0.14)",
        },
      }}
    >
      <Box
        sx={{
          flex: "0 0 auto",
          width: 52,
          height: 52,
          borderRadius: "14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: destacada ? colors.white : colors.tabSelected,
          backgroundColor: destacada ? "rgba(255, 255, 255, 0.16)" : "rgba(21, 101, 192, 0.10)",
        }}
      >
        {icono}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontFamily: typography.fontFamily,
            color: colorSecundario,
            fontWeight: 700,
            fontSize: "0.7rem",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            lineHeight: 1.3,
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{
            ...typography.kpiValue,
            color: colorTexto,
            fontSize: { xs: "1.7rem", md: "2rem" },
            lineHeight: 1.2,
          }}
        >
          {value}
        </Typography>
        <Typography
          sx={{
            fontFamily: typography.fontFamily,
            color: colorSecundario,
            fontSize: "0.75rem",
            lineHeight: 1.3,
          }}
        >
          {descripcion}
        </Typography>
      </Box>
    </Box>
  );
}

/** Tabla interna con el detalle tono / secuencia / depósito / sector de un grupo. */
function TablaDetalle({ detalle }) {
  const muestraColumnaEntrega = detalle.some((row) => row.considerado === false);

  return (
    <Table size="small" sx={{ minWidth: 820 }}>
      <TableHead>
        <TableRow>
          {["Tono", "Secuencia", "Clasificación", "Stock", "Depósito", "Sector", ...(muestraColumnaEntrega ? ["Para entrega"] : [])].map(
            (label, i) => (
              <TableCell
                key={label}
                align={
                  label === "Stock" || label === "Tono"
                    ? label === "Stock"
                      ? "right"
                      : "center"
                    : "left"
                }
                sx={{
                  ...headCellSx,
                  backgroundColor: "rgba(26, 72, 98, 0.04)",
                  py: 1,
                  px: 1.25,
                  ...(i === 0 ? { pl: 2 } : {}),
                }}
              >
                {label}
              </TableCell>
            )
          )}
        </TableRow>
      </TableHead>
      <TableBody>
        {detalle.map((row) => {
          const conStock = tieneStock(row);
          const colorDep = COLOR_DEPOSITO[row.DEPOSITO];
          const atenuada = row.considerado === false;
          return (
            <TableRow
              key={row.id}
              sx={{
                "&:last-child td": { borderBottom: 0 },
                opacity: atenuada ? 0.45 : 1,
              }}
            >
              <TableCell align="center" sx={{ ...cellaCompactaSx, pl: 2, fontWeight: 600 }}>
                {conStock ? row.TONO : sinDato}
              </TableCell>
              <TableCell
                sx={{
                  ...cellaCompactaSx,
                  whiteSpace: "nowrap",
                  color: conStock && !row.SECUENCIA ? colors.textMuted : colors.textSlate,
                  fontStyle: conStock && !row.SECUENCIA ? "italic" : "normal",
                }}
              >
                {conStock ? textoSecuencia(row) : sinDato}
              </TableCell>
              <TableCell sx={cellaCompactaSx}>
                {row.CLASIFICACION ? (
                  <Pill
                    texto={row.CLASIFICACION}
                    fondo={COLOR_CLASIFICACION[row.CLASIFICACION]?.fondo}
                    colorTexto={COLOR_CLASIFICACION[row.CLASIFICACION]?.texto}
                  />
                ) : (
                  sinDato
                )}
              </TableCell>
              <TableCell align="right" sx={{ ...cellaCompactaSx, fontWeight: 700 }}>
                {conStock ? formatNumber(row.STOCK) : sinDato}
              </TableCell>
              <TableCell sx={cellaCompactaSx}>
                {conStock ? (
                  <Pill
                    texto={row.DEPOSITO}
                    fondo={colorDep?.fondo}
                    colorTexto={colorDep?.texto}
                  />
                ) : (
                  <Typography
                    component="span"
                    sx={{ fontSize: "0.72rem", color: colors.textMuted, fontStyle: "italic" }}
                  >
                    Sin stock
                  </Typography>
                )}
              </TableCell>
              <TableCell sx={{ ...cellaCompactaSx, whiteSpace: "nowrap", fontWeight: 600 }}>
                {conStock && row.SECTOR ? row.SECTOR : ""}
              </TableCell>
              {muestraColumnaEntrega ? (
                <TableCell sx={{ ...cellaCompactaSx, fontWeight: 600, fontSize: "0.75rem" }}>
                  {row.considerado ? (
                    <Box component="span" sx={{ color: "#01723a" }}>
                      Sí
                    </Box>
                  ) : (
                    <Box component="span" sx={{ color: colors.textMuted }}>
                      No
                    </Box>
                  )}
                </TableCell>
              ) : null}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

const PendientesComerciales = () => {
  const [rows, setRows] = useState(() => mapRows(loadCache()?.items || []));
  const [loading, setLoading] = useState(() => !(loadCache()?.items?.length));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [ultimaActualizacion, setUltimaActualizacion] = useState(() => {
    const updatedAt = loadCache()?.updatedAt;
    return updatedAt ? new Date(updatedAt) : null;
  });
  const cargandoRef = useRef(false);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const [filtroArticulo, setFiltroArticulo] = useState("");
  const [filtroColor, setFiltroColor] = useState("");
  const [filtroDeposito, setFiltroDeposito] = useState("");
  const [filtroClasifDesde, setFiltroClasifDesde] = useState("");
  const [filtroClasifHasta, setFiltroClasifHasta] = useState("");
  const [orderBy, setOrderBy] = useState("ARTCOD");
  const [order, setOrder] = useState("asc");
  const [page, setPage] = useState(1);
  const [abiertos, setAbiertos] = useState(() => new Set());

  const cargarDatos = useCallback(async ({ force = false } = {}) => {
    if (cargandoRef.current) return;
    cargandoRef.current = true;
    const hayDatos = rowsRef.current.length > 0;
    if (hayDatos) setRefreshing(true);
    else setLoading(true);
    try {
      const { data, calculadoEn } = await getPendientesComerciales({ force });
      const actualizadoEn = calculadoEn ? new Date(calculadoEn) : new Date();
      const hayStock = data.some((row) => row.STOCK != null);
      if (!hayStock && rowsRef.current.some((row) => row.STOCK != null)) {
        throw new Error("La consulta de stock volvió vacía");
      }
      setRows(mapRows(data));
      setUltimaActualizacion(actualizadoEn);
      saveCache({ items: data, updatedAt: actualizadoEn.getTime() });
      setError("");
    } catch (err) {
      console.error(err);
      setError(
        "No se pudieron actualizar los pendientes comerciales. Se muestran los últimos datos cargados."
      );
    } finally {
      cargandoRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos({ force: false });
    const intervalo = setInterval(() => cargarDatos({ force: false }), INTERVALO_ACTUALIZACION_MS);
    return () => clearInterval(intervalo);
  }, [cargarDatos]);

  useEffect(() => {
    setPage(1);
  }, [filtroArticulo, filtroColor, filtroDeposito, filtroClasifDesde, filtroClasifHasta]);

  const resumen = useMemo(() => {
    const articulos = new Set(rows.map((row) => row.ARTCOD)).size;
    const combinaciones = new Set(rows.map((row) => `${row.ARTCOD}|${row.COLOR}`)).size;
    const porClave = new Map();
    rows.forEach((row) => porClave.set(`${row.ARTCOD}|${row.COLOR}`, Number(row.TOTAL_PENDIENTE) || 0));
    let total = 0;
    porClave.forEach((valor) => {
      total += valor;
    });
    return { total, articulos, combinaciones };
  }, [rows]);

  /**
   * La tabla se arma desde el pendiente (siempre todas las combinaciones artículo/color).
   * Depósito y clasificación solo definen qué stock se considera para metros / diferencia
   * (entregas). Artículo y color sí filtran qué pendientes se listan.
   * "Sin stock" es el único filtro de depósito que oculta filas (solo pendientes sin stock).
   */
  const gruposFiltrados = useMemo(() => {
    const art = normalizar(filtroArticulo.trim());
    const col = normalizar(filtroColor.trim());
    const filtroDepositoStock =
      filtroDeposito && filtroDeposito !== FILTRO_SIN_STOCK ? filtroDeposito : "";
    const soloSinStock = filtroDeposito === FILTRO_SIN_STOCK;

    /** Línea de stock que cuenta para entregas según filtros de depósito / clasificación. */
    const lineaCuentaParaEntrega = (row) => {
      if (!tieneStock(row)) return false;
      if (filtroDepositoStock && row.DEPOSITO !== filtroDepositoStock) return false;
      return clasificacionEnRango(row.CLASIFICACION, filtroClasifDesde, filtroClasifHasta);
    };

    const mapa = new Map();
    rows.forEach((row) => {
      const coincideArticulo =
        !art || normalizar(`${row.ARTCOD} ${row.PROD_COMPLETO}`).includes(art);
      const coincideColor =
        !col || normalizar(`${row.COLOR} ${row.COLOR_DESCRP}`).includes(col);
      if (!coincideArticulo || !coincideColor) return;

      const clave = `${row.ARTCOD}|${row.COLOR}`;
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          id: clave,
          ARTCOD: row.ARTCOD,
          PROD_COMPLETO: row.PROD_COMPLETO,
          COLOR: row.COLOR,
          COLOR_DESCRP: row.COLOR_DESCRP,
          TOTAL_PENDIENTE: Number(row.TOTAL_PENDIENTE) || 0,
          detalleTodos: [],
        });
      }
      mapa.get(clave).detalleTodos.push(row);
    });

    let grupos = [...mapa.values()].map((grupo) => {
      // El desplegable siempre muestra todo el stock del pendiente.
      const detalle = grupo.detalleTodos
        .filter((row) => tieneStock(row))
        .map((row) => ({
          ...row,
          considerado: lineaCuentaParaEntrega(row),
        }));
      const tieneStockReal = detalle.length > 0;
      const STOCK = detalle
        .filter((row) => row.considerado)
        .reduce((acc, row) => acc + (Number(row.STOCK) || 0), 0);
      const tieneStockConsiderado = detalle.some((row) => row.considerado);
      const lineasDescartadas = detalle.filter((row) => !row.considerado).length;

      return {
        id: grupo.id,
        ARTCOD: grupo.ARTCOD,
        PROD_COMPLETO: grupo.PROD_COMPLETO,
        COLOR: grupo.COLOR,
        COLOR_DESCRP: grupo.COLOR_DESCRP,
        TOTAL_PENDIENTE: grupo.TOTAL_PENDIENTE,
        STOCK,
        tieneStock: tieneStockConsiderado,
        tieneStockReal,
        lineasDescartadas,
        detalle,
        CLASIFICACION: tieneStockConsiderado ? clasificarStock(STOCK) : null,
        DIFERENCIA: STOCK - grupo.TOTAL_PENDIENTE,
      };
    });

    if (soloSinStock) {
      grupos = grupos.filter((g) => !g.tieneStockReal);
    }

    const factor = order === "asc" ? 1 : -1;
    const comparar = (a, b) =>
      String(a ?? "").localeCompare(String(b ?? ""), "es", { numeric: true, sensitivity: "base" });

    return grupos.sort((a, b) => {
      if (CAMPOS_NUMERICOS.includes(orderBy)) {
        if (orderBy === "STOCK" && a.tieneStock !== b.tieneStock) {
          return a.tieneStock ? -1 : 1;
        }
        const diff = (Number(a[orderBy]) || 0) - (Number(b[orderBy]) || 0);
        if (diff !== 0) return diff * factor;
      } else {
        const cmp =
          orderBy === "PROD_COMPLETO"
            ? comparar(descripcionSinCodigo(a), descripcionSinCodigo(b))
            : comparar(a[orderBy], b[orderBy]);
        if (cmp !== 0) return cmp * factor;
      }
      return comparar(a.ARTCOD, b.ARTCOD) || comparar(a.COLOR, b.COLOR);
    });
  }, [
    rows,
    filtroArticulo,
    filtroColor,
    filtroDeposito,
    filtroClasifDesde,
    filtroClasifHasta,
    orderBy,
    order,
  ]);

  const totalFiltrado = useMemo(
    () => gruposFiltrados.reduce((acc, g) => acc + (Number(g.TOTAL_PENDIENTE) || 0), 0),
    [gruposFiltrados]
  );
  const stockFiltrado = useMemo(
    () => gruposFiltrados.reduce((acc, g) => acc + (Number(g.STOCK) || 0), 0),
    [gruposFiltrados]
  );
  const diferenciaFiltrada = useMemo(
    () => gruposFiltrados.reduce((acc, g) => acc + (Number(g.DIFERENCIA) || 0), 0),
    [gruposFiltrados]
  );

  const cantidadPaginas = Math.max(1, Math.ceil(gruposFiltrados.length / FILAS_POR_PAGINA));
  const paginaActual = Math.min(page, cantidadPaginas);
  const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
  const gruposPagina = gruposFiltrados.slice(inicio, inicio + FILAS_POR_PAGINA);
  const hayFiltros = Boolean(
    filtroArticulo.trim() ||
      filtroColor.trim() ||
      filtroDeposito ||
      filtroClasifDesde ||
      filtroClasifHasta
  );

  const handleSort = (campo) => {
    if (orderBy === campo) {
      setOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setOrderBy(campo);
      setOrder(CAMPOS_DESCENDENTES_AL_INICIO.includes(campo) ? "desc" : "asc");
    }
    setPage(1);
  };

  const toggleGrupo = (id) => {
    setAbiertos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const limpiarFiltros = () => {
    setFiltroArticulo("");
    setFiltroColor("");
    setFiltroDeposito("");
    setFiltroClasifDesde("");
    setFiltroClasifHasta("");
    setPage(1);
  };

  const exportarExcel = () => {
    const resumenSheet = gruposFiltrados.map((g) => ({
      "Cód. artículo": g.ARTCOD,
      Descripción: descripcionSinCodigo(g),
      Color: g.COLOR,
      "Descripción color": g.COLOR_DESCRP ?? "",
      Clasificación: g.CLASIFICACION ?? "",
      Stock: g.tieneStock ? g.STOCK : "",
      Pendiente: g.TOTAL_PENDIENTE,
      Diferencia: g.DIFERENCIA,
      "Diferencia (texto)": textoDiferencia(g.DIFERENCIA),
    }));
    const detalleSheet = gruposFiltrados.flatMap((g) =>
      g.detalle.map((row) => ({
        "Cód. artículo": g.ARTCOD,
        Descripción: descripcionSinCodigo(g),
        Color: g.COLOR,
        "Descripción color": g.COLOR_DESCRP ?? "",
        Tono: tieneStock(row) ? row.TONO : "",
        Secuencia: textoSecuencia(row),
        Clasificación: row.CLASIFICACION ?? "",
        Stock: tieneStock(row) ? Number(row.STOCK) || 0 : "",
        Depósito: row.DEPOSITO ?? "",
        Sector: tieneStock(row) ? row.SECTOR || "" : "",
        "Para entrega": row.considerado ? "Sí" : "No",
        Pendiente: g.TOTAL_PENDIENTE,
        Diferencia: g.DIFERENCIA,
        "Diferencia (texto)": textoDiferencia(g.DIFERENCIA),
      }))
    );

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(resumenSheet), "Resumen");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(detalleSheet), "Detalle");
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    saveAs(
      new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      "Pendientes comerciales.xlsx"
    );
  };

  return (
    <HeaderYFooter titulo="ALPACLADD" routes={routes} color="alpacladd" showFooter={false}>
      <Box sx={{ px: { xs: 1, md: 3 }, py: 2, pb: 8 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            mb: 2,
            gap: 2,
          }}
        >
          <Box>
            <Typography sx={{ ...typography.cardTitle, fontSize: "1.2rem", mb: 0.5 }}>
              Pendientes comerciales
            </Typography>
            <Typography
              sx={{ fontFamily: typography.fontFamily, color: colors.textMuted, fontSize: "0.85rem" }}
            >
              La tabla parte del pendiente completo. Depósito y clasificación solo cambian qué stock se
              considera para las entregas (y cuánto falta o sobra).
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.6, mt: 0.6, color: colors.textMuted }}>
              <UpdateOutlined sx={{ fontSize: 16 }} />
              <Typography sx={{ fontFamily: typography.fontFamily, fontSize: "0.75rem" }}>
                {ultimaActualizacion
                  ? `Actualizado a las ${ultimaActualizacion.toLocaleTimeString("es-AR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })} · se actualiza cada 5 minutos${refreshing ? " · actualizando…" : ""}`
                  : "Cargando datos..."}
              </Typography>
            </Box>
          </Box>
          <Button
            variant="contained"
            onClick={() => cargarDatos({ force: true })}
            disabled={loading || refreshing}
            startIcon={
              loading || refreshing ? <CircularProgress size={16} color="inherit" /> : <RefreshIcon />
            }
            sx={primaryBtnSx}
          >
            Actualizar
          </Button>
        </Box>

        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
            gap: 2,
            mb: 2.5,
          }}
        >
          <Box sx={{ gridColumn: { sm: "1 / -1", md: "auto" }, display: "flex" }}>
            <KpiCard
              destacada
              label="Total pendiente"
              value={formatNumber(resumen.total)}
              descripcion="Suma de todos los saldos pendientes"
              icono={<Inventory2Outlined sx={{ fontSize: 28 }} />}
            />
          </Box>
          <Box sx={{ display: "flex" }}>
            <KpiCard
              label="Artículos"
              value={resumen.articulos}
              descripcion="Códigos distintos con saldo"
              icono={<CategoryOutlined sx={{ fontSize: 28 }} />}
            />
          </Box>
          <Box sx={{ display: "flex" }}>
            <KpiCard
              label="Artículo / color"
              value={resumen.combinaciones}
              descripcion="Combinaciones con saldo pendiente"
              icono={<PaletteOutlined sx={{ fontSize: 28 }} />}
            />
          </Box>
        </Box>

        <CardAlpa sx={{ mt: 0 }}>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              p: 2,
              pb: 1.5,
            }}
          >
            <Box>
              <Typography sx={{ ...typography.cardTitle, fontSize: "1rem" }}>
                Detalle de pendientes y stock
              </Typography>
              <Typography
                sx={{
                  fontFamily: typography.fontFamily,
                  fontSize: "0.75rem",
                  color: colors.textMuted,
                  mt: 0.35,
                }}
              >
                Stock = metros que cumplen el filtro · Diferencia = stock − pendiente ·{" "}
                <Box component="span" sx={{ color: "#01723a", fontWeight: 700 }}>
                  verde = sobra
                </Box>
                {" · "}
                <Box component="span" sx={{ color: "#b71c1c", fontWeight: 700 }}>
                  rojo = falta
                </Box>
              </Typography>
            </Box>

            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, alignItems: "center" }}>
              <TextField
                size="small"
                placeholder="Filtrar por artículo..."
                value={filtroArticulo}
                onChange={(e) => setFiltroArticulo(e.target.value)}
                sx={filterFieldSx}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 18, color: colors.textMuted }} />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                size="small"
                placeholder="Filtrar por color..."
                value={filtroColor}
                onChange={(e) => setFiltroColor(e.target.value)}
                sx={{ ...filterFieldSx, minWidth: { xs: "100%", sm: 180 } }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 18, color: colors.textMuted }} />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                select
                size="small"
                value={filtroDeposito}
                onChange={(e) => setFiltroDeposito(e.target.value)}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (valor) =>
                    valor === ""
                      ? "Todos los depósitos"
                      : valor === FILTRO_SIN_STOCK
                      ? "Sin stock"
                      : valor,
                }}
                inputProps={{ "aria-label": "Filtrar por depósito" }}
                sx={{ ...filterFieldSx, minWidth: { xs: "100%", sm: 180 } }}
              >
                <MenuItem value="" sx={{ fontFamily: typography.fontFamily, fontSize: "0.85rem" }}>
                  Todos los depósitos
                </MenuItem>
                {OPCIONES_DEPOSITO.map((deposito) => (
                  <MenuItem
                    key={deposito}
                    value={deposito}
                    sx={{ fontFamily: typography.fontFamily, fontSize: "0.85rem" }}
                  >
                    {deposito}
                  </MenuItem>
                ))}
                <MenuItem
                  value={FILTRO_SIN_STOCK}
                  sx={{ fontFamily: typography.fontFamily, fontSize: "0.85rem", fontStyle: "italic" }}
                >
                  Sin stock
                </MenuItem>
              </TextField>
              <TextField
                select
                size="small"
                value={filtroClasifDesde}
                onChange={(e) => setFiltroClasifDesde(e.target.value)}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (valor) => (valor === "" ? "Clasif. desde" : valor),
                }}
                inputProps={{ "aria-label": "Clasificación desde" }}
                sx={{ ...filterFieldSx, minWidth: { xs: "100%", sm: 150 } }}
              >
                <MenuItem value="" sx={{ fontFamily: typography.fontFamily, fontSize: "0.85rem" }}>
                  Clasif. desde (todas)
                </MenuItem>
                {OPCIONES_CLASIFICACION.map((clasif) => (
                  <MenuItem
                    key={`desde-${clasif}`}
                    value={clasif}
                    sx={{ fontFamily: typography.fontFamily, fontSize: "0.85rem" }}
                  >
                    {clasif}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                value={filtroClasifHasta}
                onChange={(e) => setFiltroClasifHasta(e.target.value)}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (valor) => (valor === "" ? "Clasif. hasta" : valor),
                }}
                inputProps={{ "aria-label": "Clasificación hasta" }}
                sx={{ ...filterFieldSx, minWidth: { xs: "100%", sm: 150 } }}
              >
                <MenuItem value="" sx={{ fontFamily: typography.fontFamily, fontSize: "0.85rem" }}>
                  Clasif. hasta (todas)
                </MenuItem>
                {OPCIONES_CLASIFICACION.map((clasif) => (
                  <MenuItem
                    key={`hasta-${clasif}`}
                    value={clasif}
                    sx={{ fontFamily: typography.fontFamily, fontSize: "0.85rem" }}
                  >
                    {clasif}
                  </MenuItem>
                ))}
              </TextField>
              <Button
                variant="outlined"
                onClick={limpiarFiltros}
                disabled={!hayFiltros}
                startIcon={<FilterAltOffOutlined />}
                sx={{
                  ...outlineBtnSx,
                  color: colors.textSlate,
                  borderColor: colors.borderCard,
                  "&:hover": {
                    borderColor: colors.brand,
                    backgroundColor: "rgba(26, 72, 98, 0.06)",
                  },
                }}
              >
                Limpiar
              </Button>
              <Button
                variant="outlined"
                onClick={exportarExcel}
                disabled={!gruposFiltrados.length}
                startIcon={<SummarizeIcon />}
                sx={outlineBtnSx}
              >
                Excel
              </Button>
            </Box>
          </Box>

          <TableContainer sx={{ px: 1 }}>
            <Table size="small" sx={{ minWidth: 860 }}>
              <TableHead>
                <TableRow>
                  {COLUMNAS.map((col) => (
                    <TableCell
                      key={col.id}
                      align={col.align || "left"}
                      sx={{
                        ...headCellSx,
                        px: 1.25,
                        width: col.width,
                        ...(col.id === "STOCK" || col.id === "TOTAL_PENDIENTE" || col.id === "DIFERENCIA"
                          ? { pr: 3 }
                          : {}),
                      }}
                      sortDirection={orderBy === col.id ? order : false}
                    >
                      {col.ordenable ? (
                        <TableSortLabel
                          active={orderBy === col.id}
                          direction={orderBy === col.id ? order : "asc"}
                          onClick={() => handleSort(col.id)}
                          sx={sortLabelSx}
                        >
                          {col.label}
                        </TableSortLabel>
                      ) : (
                        col.label
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {loading && rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={COLUMNAS.length} align="center" sx={{ py: 6, border: 0 }}>
                      <CircularProgress size={28} />
                    </TableCell>
                  </TableRow>
                ) : gruposPagina.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={COLUMNAS.length} align="center" sx={{ py: 6, border: 0 }}>
                      <Typography sx={{ fontFamily: typography.fontFamily, color: colors.textMuted }}>
                        {hayFiltros
                          ? "No hay resultados para los filtros aplicados."
                          : "No hay pendientes comerciales para mostrar."}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  gruposPagina.map((grupo) => {
                    const abierto = abiertos.has(grupo.id);
                    const puedeExpandir = grupo.detalle.length > 0;
                    return (
                      <React.Fragment key={grupo.id}>
                        <TableRow
                          hover
                          onClick={() => puedeExpandir && toggleGrupo(grupo.id)}
                          sx={{
                            cursor: puedeExpandir ? "pointer" : "default",
                            backgroundColor: abierto ? "rgba(21, 101, 192, 0.04)" : "transparent",
                            "&:hover": { backgroundColor: "rgba(21, 101, 192, 0.04)" },
                            "& td": { borderBottom: abierto ? 0 : undefined },
                          }}
                        >
                          <TableCell sx={{ ...cellaCompactaSx, width: 44, px: 0.5 }}>
                            {puedeExpandir ? (
                              <IconButton
                                size="small"
                                aria-label={abierto ? "Ocultar detalle" : "Ver detalle"}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleGrupo(grupo.id);
                                }}
                                sx={{ color: colors.tabSelected }}
                              >
                                {abierto ? (
                                  <KeyboardArrowDownIcon fontSize="small" />
                                ) : (
                                  <KeyboardArrowRightIcon fontSize="small" />
                                )}
                              </IconButton>
                            ) : null}
                          </TableCell>
                          <TableCell sx={{ ...cellaCompactaSx, fontWeight: 700, color: colors.tabSelected }}>
                            {grupo.ARTCOD}
                          </TableCell>
                          <TableCell sx={{ ...cellaCompactaSx, minWidth: 190, color: colors.textSlate }}>
                            {descripcionSinCodigo(grupo)}
                          </TableCell>
                          <TableCell sx={{ ...cellaCompactaSx, color: colors.textMuted, whiteSpace: "nowrap" }}>
                            {grupo.COLOR}
                          </TableCell>
                          <TableCell sx={{ ...cellaCompactaSx, fontWeight: 600, color: colors.textSlate }}>
                            {grupo.COLOR_DESCRP || "Sin descripción"}
                          </TableCell>
                          <TableCell sx={cellaCompactaSx}>
                            {grupo.CLASIFICACION ? (
                              <Pill
                                texto={grupo.CLASIFICACION}
                                fondo={COLOR_CLASIFICACION[grupo.CLASIFICACION]?.fondo}
                                colorTexto={COLOR_CLASIFICACION[grupo.CLASIFICACION]?.texto}
                              />
                            ) : (
                              sinDato
                            )}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{ ...cellaCompactaSx, pr: 3, fontWeight: 700, color: colors.textSlate }}
                          >
                            {grupo.tieneStock ? formatNumber(grupo.STOCK) : sinDato}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              ...cellaCompactaSx,
                              pr: 3,
                              fontWeight: 700,
                              color: colors.brand,
                              fontSize: "0.85rem",
                            }}
                          >
                            {formatNumber(grupo.TOTAL_PENDIENTE)}
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              ...cellaCompactaSx,
                              pr: 3,
                              fontWeight: 700,
                              color: colorDiferencia(grupo.DIFERENCIA),
                              fontSize: "0.8rem",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {textoDiferencia(grupo.DIFERENCIA)}
                          </TableCell>
                        </TableRow>

                        <TableRow>
                          <TableCell
                            colSpan={COLUMNAS.length}
                            sx={{
                              py: 0,
                              px: 0,
                              borderBottom: abierto ? `1px solid ${colors.borderSlate08}` : 0,
                              backgroundColor: "rgba(26, 72, 98, 0.03)",
                            }}
                          >
                            <Collapse in={abierto} timeout="auto" unmountOnExit>
                              <Box sx={{ px: 1.5, py: 1.25 }}>
                                <Typography
                                  sx={{
                                    fontFamily: typography.fontFamily,
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    letterSpacing: "0.06em",
                                    textTransform: "uppercase",
                                    color: colors.textMuted,
                                    mb: 0.75,
                                    pl: 0.5,
                                  }}
                                >
                                  Detalle de stock · {grupo.detalle.length}{" "}
                                  {grupo.detalle.length === 1 ? "línea" : "líneas"}
                                  {grupo.lineasDescartadas > 0
                                    ? ` · ${grupo.lineasDescartadas} no cuentan para entrega con el filtro actual`
                                    : ""}
                                </Typography>
                                <TablaDetalle detalle={grupo.detalle} />
                              </Box>
                            </Collapse>
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              px: 2,
              py: 1.5,
              borderTop: `1px solid ${colors.borderSlate08}`,
            }}
          >
            <Typography
              sx={{ fontFamily: typography.fontFamily, color: colors.textMuted, fontSize: "0.8rem" }}
            >
              {gruposFiltrados.length === 0
                ? "0 resultados"
                : `Mostrando ${inicio + 1}–${Math.min(inicio + FILAS_POR_PAGINA, gruposFiltrados.length)} de ${gruposFiltrados.length}`}
              {hayFiltros && gruposFiltrados.length > 0
                ? ` · Pendiente: ${formatNumber(totalFiltrado)} · Stock: ${formatNumber(stockFiltrado)} · Diferencia: ${formatNumber(diferenciaFiltrada)}`
                : ""}
            </Typography>

            {cantidadPaginas > 1 ? (
              <Pagination
                count={cantidadPaginas}
                page={paginaActual}
                onChange={(_, value) => setPage(value)}
                color="primary"
                shape="rounded"
                size="small"
                sx={{ "& .MuiPaginationItem-root": { fontFamily: typography.fontFamily, fontWeight: 600 } }}
              />
            ) : null}
          </Box>
        </CardAlpa>
      </Box>
    </HeaderYFooter>
  );
};

export default PendientesComerciales;
