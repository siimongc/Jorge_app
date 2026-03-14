from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import io
from procesador import process_financial_data

app = FastAPI(title="API Financiera - PyG Dashboard")

# Configurar CORS para que el frontend pueda comunicarse
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # En producción cambiar por el dominio del frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "ok", "message": "API Financiera funcionando correctamente"}

@app.post("/upload")
async def upload_excel(file: UploadFile = File(...)):
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="El archivo debe ser un Excel (.xlsx o .xls)")
    
    try:
        start_time = pd.Timestamp.now()
        contents = await file.read()
        
        # Leer el excel SIN cabecera porque es transpuesto (la cabecera real está en la columna A)
        df = pd.read_excel(io.BytesIO(contents), header=None)
        
        # Procesar los datos a través del script de pandas
        processed_json = process_financial_data(df)
        
        # Añadir metadata de la petición
        processed_json["filename"] = file.filename
        processed_json["processing_time_ms"] = float((pd.Timestamp.now() - start_time).total_seconds() * 1000)
        
        return processed_json
        
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error procesando el archivo: {str(e)}")
