import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import CancelIcon from "@mui/icons-material/Cancel";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import InfoIcon from "@mui/icons-material/Info";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import CardAlpa from "../../../../components/Plantilla/CardAlpa";
import { colors, typography } from "../../../../styles/alpacladdFvDesignTokens";
import { getStockTotalPlanta, putAgregarRolloDeposito, getBuscarRolloAlpa } from "../../API/APIFunctions";
import {
  dialogPaperSx,
  dialogTitleSx,
  fieldSx,
  primaryBtnSx,
} from "./rolloFormStyles";

function FormAgregarRollo() {
  const [mensaje, setMensaje] = useState("");
  const [openDialog, setopenDialog] = useState(false);
  const [openError, setopenError] = useState(false);
  const [rollo, setRollo] = useState("");
  const [secuencia, setSecuencia] = useState("");
  const [partida, setPartida] = useState("");
  const [articulo, setArticulo] = useState("");
  const [nombreArticulo, setNombreArticulo] = useState("");
  const [dibujo, setDibujo] = useState("");
  const [peso, setPeso] = useState("");
  const [metros, setMetros] = useState("");
  const [ancho, setAncho] = useState("");
  const [fecha, setFecha] = useState("");
  const [telar, setTelar] = useState("");
  const [destino, setDestino] = useState("");
  const [rack, setRack] = useState("");
  const [cadena, setCadena] = useState("");
  const [titulo, setTitulo] = useState("");
  const [habilitarWarning, setHabilitarWarning] = useState(false);
  const [mensajeAlerta, setMensajeAlerta] = useState("");
  const [rollosUsados, setRollosUsados] = useState([]);

  async function toggleOpenErrorWithDelay() {
    setopenError(true);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    setopenError(false);
  }

  async function toggleOpenDialogWithDelay() {
    setopenDialog(true);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    setopenDialog(false);
  }

  async function fetchRollosEnStock() {
    try {
      let respuesta = await getStockTotalPlanta();
      if (respuesta?.data?.length > 0) {
        const rollosUsados = respuesta.data.map((item) => item.rollo);
        setRollosUsados(rollosUsados);
      } else {
        setRollosUsados([]);
      }
    } catch (error) {
      console.error("Error buscando rollos en stock:", error);
    }
  }

  useEffect(() => {
    fetchRollosEnStock();
  }, []);

  function validarRolloExistente(rollo) {
    if (rollosUsados.includes(parseInt(rollo))) {
      setMensaje("El rollo ya fue registrado anteriormente");
      toggleOpenErrorWithDelay();
      return true;
    }
    return false;
  }

  async function handleRegistrar() {
    let datos = {
      rollo: rollo,
      secuencia: secuencia,
      partida: partida,
      articulo: articulo,
      metros: metros,
      fecha: fecha,
      destino: destino,
      rack: rack,
      telar: telar,
    };
    if (rollo.length !== 8) {
      setMensaje("El código del rollo debe tener 8 dígitos");
      toggleOpenErrorWithDelay();
      return;
    }
    if (validarRolloExistente(rollo)) {
      return;
    }
    if (articulo === "" || secuencia === "" || metros === "") {
      setMensaje("Error en 1 o más campos");
      toggleOpenErrorWithDelay();
      return;
    }
    if (destino === "deposito" && rack === "") {
      setMensaje("No se puede registrar un rollo en deposito sin el número de rack");
      toggleOpenErrorWithDelay();
      return;
    }
    if (destino !== "deposito" && destino !== "piso") {
      setMensaje("Debe elegir algun destino para el rollo");
      toggleOpenErrorWithDelay();
      return;
    }

    try {
      let respuesta = await putAgregarRolloDeposito(datos);
      if (respuesta.status >= 200 && respuesta.status < 300) {
        toggleOpenDialogWithDelay();
      } else {
        toggleOpenErrorWithDelay();
      }
    } catch (error) {
      console.error("Error registrando:", error);
    }
  }

  const setData = (rollo) => {
    try {
      setSecuencia(rollo.secuencia);
      setPartida(rollo.partida);
      setArticulo(rollo.articulo);
      setNombreArticulo(rollo.nombre_articulo);
      setPeso(rollo.kilos);
      setMetros(rollo.metros);
      setAncho(rollo.ancho);
      setFecha(rollo.fecha_registro);
      setTelar(rollo.telar);
      setMensajeAlerta("Estas por agregar el rollo " + rollo.rollo + " al Stock. ¿Estás seguro?");
      setHabilitarWarning(true);
    } catch (error) {
      console.error("Error buscando rollo:", error);
    }
  };

  async function handleRollo(e) {
    setRollo(e.target.value);

    if (e.target.value.length !== 8) {
      setSecuencia("");
      setPartida("");
      setArticulo("");
      setNombreArticulo("");
      setDibujo("");
      setPeso("");
      setMetros("");
      setAncho("");
      setFecha("");
      setTelar("");
      setDestino("");
      setRack("");
      setCadena("");
      setTitulo("");
      setMensajeAlerta("");
      setHabilitarWarning(false);
    }
    if (e.target.value.length === 8) {
      if (validarRolloExistente(e.target.value)) {
        return;
      }
      try {
        let respuesta = await getBuscarRolloAlpa(e.target.value);
        if (respuesta.data && Array.isArray(respuesta.data) && respuesta.data.length > 0) {
          setData(respuesta.data[0]);
        }
      } catch (error) {
        console.error("Error buscando rollo:", error);
      }
    }
  }

  return (
    <>
      <Box
        sx={{
          display: "flex",
          width: { xs: "100%", md: "88%", lg: "78%" },
          justifyContent: "center",
          margin: "0 auto",
          px: 1,
          py: 1,
        }}
      >
        <CardAlpa sx={{ width: "100%", mt: 0 }}>
          <Grid container spacing={2} padding={2.5}>
            <Grid item xs={12}>
              <Typography sx={{ ...typography.cardTitle, mb: 0.5 }}>Agregar rollo</Typography>
              <Typography
                variant="body2"
                sx={{ fontFamily: typography.fontFamily, color: colors.textMuted }}
              >
                Ingresá el código de 8 dígitos para completar los datos y registrar el rollo en stock.
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Rollo"
                value={rollo}
                id="Form-Rollo"
                variant="outlined"
                type="number"
                onChange={handleRollo}
                autoFocus
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Artículo"
                value={articulo}
                id="Form-Articulo"
                variant="outlined"
                onChange={(e) => setArticulo(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Nombre"
                value={nombreArticulo}
                id="Form-NombreArticulo"
                variant="outlined"
                onChange={(e) => setNombreArticulo(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Secuencia"
                value={secuencia}
                id="Form-Secuencia"
                variant="outlined"
                type="number"
                fullWidth
                sx={fieldSx}
                InputProps={{ readOnly: true }}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Partida"
                value={partida}
                id="Form-Partida"
                variant="outlined"
                onChange={(e) => setPartida(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Telar"
                value={telar}
                id="Form-Telar"
                variant="outlined"
                type="number"
                onChange={(e) => setTelar(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Peso [Kg]"
                value={peso}
                id="Form-Peso"
                variant="outlined"
                type="number"
                onChange={(e) => setPeso(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Largo [m]"
                value={metros}
                id="Form-Metros"
                variant="outlined"
                type="number"
                onChange={(e) => setMetros(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="Fecha tejido"
                value={fecha}
                id="Form-Fecha"
                variant="outlined"
                onChange={(e) => setFecha(e.target.value)}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                id="Form-Destino"
                label="Destino"
                variant="outlined"
                select
                value={destino}
                onChange={(event) => setDestino(event.target.value)}
                fullWidth
                sx={fieldSx}
              >
                <MenuItem value="">
                  <em>Destino</em>
                </MenuItem>
                <MenuItem value="piso">Piso</MenuItem>
                <MenuItem value="deposito">Depósito</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                label="N° Rack"
                value={rack}
                id="Form-Rack"
                variant="outlined"
                onChange={(e) => setRack(e.target.value)}
                disabled={destino !== "deposito"}
                fullWidth
                sx={fieldSx}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3} sx={{ display: "flex", alignItems: "stretch" }}>
              <Button
                variant="contained"
                fullWidth
                startIcon={<AddCircleOutlineIcon />}
                onClick={handleRegistrar}
                sx={primaryBtnSx}
              >
                Agregar rollo
              </Button>
            </Grid>

            {habilitarWarning ? (
              <Grid item xs={12}>
                <Alert
                  icon={<InfoIcon fontSize="inherit" />}
                  severity="success"
                  sx={{ fontFamily: typography.fontFamily, borderRadius: "10px" }}
                >
                  {mensajeAlerta}
                </Alert>
              </Grid>
            ) : null}
          </Grid>
        </CardAlpa>
      </Box>

      <Dialog open={openDialog} PaperProps={{ sx: dialogPaperSx }}>
        <DialogTitle sx={{ ...dialogTitleSx, background: "#01723a" }}>
          <TaskAltIcon />
          Datos enviados con éxito
        </DialogTitle>
      </Dialog>

      <Dialog open={openError} PaperProps={{ sx: dialogPaperSx }}>
        <DialogTitle sx={{ ...dialogTitleSx, background: "#8d2f2f" }}>
          <CancelIcon />
          {mensaje}
        </DialogTitle>
      </Dialog>
    </>
  );
}

export default FormAgregarRollo;
