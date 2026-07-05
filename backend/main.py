from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib 
import numpy as np

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


model = joblib.load("diabetes_model.pkl")
scaler = joblib.load("scaler (1).pkl")

class DiabetesData(BaseModel):
   
    Pregnancies: int
    Glucose: float
    BloodPressure: float
    SkinThickness: float
    Insulin: float
    BMI: float
    DiabetesPedigreeFunction: float
    Age: int

@app.get("/")
def home():
    return {"message": "Welcome to the Diabetes Prediction API!"}

@app.post("/predict")
def predict(data: DiabetesData):
    
    input_data = np.array([[
        data.Pregnancies,
        data.Glucose,
        data.BloodPressure,
        data.SkinThickness,
        data.Insulin,
        data.BMI,
        data.DiabetesPedigreeFunction,
        data.Age
    ]])

    input_scaled = scaler.transform(input_data)

    predication = model.predict(input_scaled)

    probability = model.predict_proba(input_scaled)

    return {
        "prediction": int(predication[0]),
        "probability": float(probability[0][1])
    }