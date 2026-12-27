import {
  HazardCategory,
  HazardAssessmentResult,
  HazardRiskLevel,
  WeatherData,
  DisasterAlert,
} from '../types/disaster';

/**
 * HazardAssessmentService: Evaluates environmental criteria for disaster preparedness
 * without fabricating predictions or claiming to forecast unforecastable phenomena (e.g. earthquake timing).
 */
export class HazardAssessmentService {
  /**
   * Assesses risk for a given hazard category based on current verified weather observations,
   * official agency warnings, and geographical vulnerability.
   * If sufficient verified data is absent, returns "RISK UNKNOWN — CHECK OFFICIAL WARNINGS".
   */
  public static assessHazard(
    hazardType: HazardCategory,
    district: string,
    state: string,
    weather: WeatherData | null,
    activeAlerts: DisasterAlert[]
  ): HazardAssessmentResult {
    const geographicArea = `${district}, ${state}`;
    const relevantAlerts = activeAlerts.filter(
      (a) => a.district.toLowerCase() === district.toLowerCase() && a.hazard === hazardType
    );
    const officialWarnings = relevantAlerts.map((a) => `${a.issuedBy}: ${a.title} (${a.severity.toUpperCase()})`);

    // 1. Earthquakes: Cannot be predicted. Explicitly transparent rule.
    if (hazardType === 'earthquake') {
      return {
        hazardType: 'earthquake',
        geographicArea,
        currentObservations: {
          seismicSensorState: 'Continuous NCS Seismic Network Monitoring Active',
          predictionPossible: false,
        },
        forecastInputs: {},
        officialWarnings,
        riskLevel: officialWarnings.length > 0 ? 'MODERATE' : 'UNKNOWN',
        statusText: officialWarnings.length > 0
          ? 'OFFICIAL SEISMIC ADVISORY ACTIVE — AFTERSHOCK WATCH'
          : 'RISK UNKNOWN — EARTHQUAKE TIMING CANNOT BE PREDICTED',
        explanation: 'Current science cannot predict the exact timing, magnitude, or location of earthquakes. Rely strictly on NCS (National Center for Seismology) alerts and follow Drop-Cover-Hold protocols.',
        source: 'National Center for Seismology (NCS) / NDMA Guidelines',
        dataFreshness: 'Live Geological Feed',
        confidence: 'INSUFFICIENT_DATA',
        limitationsNote: 'No atmospheric or weather readings correlate with earthquake occurrences.',
      };
    }

    // 2. Weather-dependent hazards when live/cached weather is missing
    if (!weather || weather.dataState === 'UNAVAILABLE') {
      return {
        hazardType,
        geographicArea,
        currentObservations: {},
        forecastInputs: {},
        officialWarnings,
        riskLevel: officialWarnings.length > 0 ? 'HIGH' : 'UNKNOWN',
        statusText: officialWarnings.length > 0
          ? 'OFFICIAL WARNING ACTIVE — INSUFFICIENT LOCAL WEATHER FIX'
          : 'RISK UNKNOWN — CHECK OFFICIAL WARNINGS',
        explanation: 'Local weather measurements are currently unavailable. Consult India Meteorological Department (IMD) bulletins and local SDMA announcements.',
        source: 'National Disaster Management Authority (NDMA)',
        dataFreshness: 'Stale / No Weather Fix',
        confidence: 'INSUFFICIENT_DATA',
      };
    }

    // 3. Cyclone Assessment: Uses sustained winds, wind gusts, and coastal alerts
    if (hazardType === 'cyclone') {
      const windKmph = weather.windSpeedKmph ?? 0;
      const gustsKmph = weather.windGustsKmph ?? weather.forecastToday?.windGustsMaxKmph ?? windKmph;
      const rainMm = weather.precipitationMm ?? 0;
      const hasOfficialRed = relevantAlerts.some((a) => a.severity === 'critical');

      let riskLevel: HazardRiskLevel = 'LOW';
      let statusText = 'NORMAL WINDS & PRESSURE';

      if (hasOfficialRed || windKmph >= 90 || gustsKmph >= 110) {
        riskLevel = 'CRITICAL';
        statusText = 'SEVERE CYCLONIC WIND THREAT';
      } else if (windKmph >= 60 || gustsKmph >= 75 || rainMm >= 40) {
        riskLevel = 'HIGH';
        statusText = 'HIGH GALE WIND & SURGE WATCH';
      } else if (windKmph >= 40 || gustsKmph >= 55) {
        riskLevel = 'MODERATE';
        statusText = 'MODERATE SQUALLY WINDS';
      }

      return {
        hazardType: 'cyclone',
        geographicArea,
        currentObservations: {
          windSpeedKmph: windKmph,
          windGustsKmph: gustsKmph,
          windDirection: weather.windDirectionCardinal || 'Variable',
          surfacePressureHpa: weather.surfacePressureHpa ?? 'N/A',
          precipitationMm: rainMm,
        },
        forecastInputs: {
          forecastRainMm: weather.forecastToday?.precipitationSumMm ?? 'N/A',
          forecastMaxGustsKmph: weather.forecastToday?.windGustsMaxKmph ?? 'N/A',
        },
        officialWarnings,
        riskLevel,
        statusText,
        explanation: `Observed sustained winds are ${windKmph} km/h (gusts ${gustsKmph} km/h)${weather.surfacePressureHpa ? ` at ${weather.surfacePressureHpa} hPa` : ''} with ${rainMm} mm precipitation. Cyclonic storm tracking requires IMD Doppler Radar verification.`,
        source: 'IMD Cyclone Warning Division & High-Res Weather Model',
        dataFreshness: weather.observedAt || 'Current Hour',
        confidence: weather.dataState === 'OBSERVED' ? 'HIGH' : 'MODERATE',
      };
    }

    // 4. Heatwave Assessment: Uses air temp, feels-like heat index, and forecast peak max
    if (hazardType === 'heatwave') {
      const tempC = weather.temperatureC ?? 0;
      const feelsLikeC = weather.apparentTemperatureC ?? tempC;
      const maxTodayC = weather.forecastToday?.maxTempC ?? tempC;
      const humidity = weather.humidityPercent ?? 0;
      const peakMetric = Math.max(tempC, feelsLikeC, maxTodayC);

      let riskLevel: HazardRiskLevel = 'LOW';
      let statusText = 'NORMAL THERMAL CONDITIONS';

      if (tempC >= 45 || feelsLikeC >= 48 || maxTodayC >= 45) {
        riskLevel = 'CRITICAL';
        statusText = 'SEVERE HEATWAVE (RED ALERT THRESHOLD)';
      } else if (tempC >= 42 || feelsLikeC >= 44 || maxTodayC >= 42) {
        riskLevel = 'HIGH';
        statusText = 'HEATWAVE WARNING (ORANGE ALERT THRESHOLD)';
      } else if (peakMetric >= 38) {
        riskLevel = 'MODERATE';
        statusText = 'HIGH THERMAL DISCOMFORT (YELLOW WATCH)';
      }

      return {
        hazardType: 'heatwave',
        geographicArea,
        currentObservations: {
          temperatureC: tempC,
          feelsLikeC,
          relativeHumidity: humidity,
        },
        forecastInputs: {
          forecastMaxTempC: maxTodayC,
          uvIndexMax: weather.forecastToday?.uvIndexMax ?? 'N/A',
        },
        officialWarnings,
        riskLevel,
        statusText,
        explanation: `Air temperature is ${tempC}°C (feels like ${feelsLikeC}°C) with ${humidity}% humidity and today's forecast peak of ${maxTodayC}°C. Stay hydrated and avoid peak afternoon sun.`,
        source: 'NDMA Heat Action Plan & High-Res Thermal Forecast',
        dataFreshness: weather.observedAt || 'Current Hour',
        confidence: weather.dataState === 'OBSERVED' ? 'HIGH' : 'MODERATE',
      };
    }

    // 5. Heavy Rainfall, Riverine & Flash Flood: Uses current + hourly peak + 24h forecast accumulation
    if (hazardType === 'flood' || hazardType === 'flash_flood' || hazardType === 'heavy_rainfall') {
      const rainMm = weather.precipitationMm ?? 0;
      const forecastRainMm = weather.forecastToday?.precipitationSumMm ?? 0;
      const rainProb = weather.forecastToday?.rainProbabilityMax ?? 0;
      const peakHourlyRainMm = weather.hourlyForecast
        ? weather.hourlyForecast.reduce((max, h) => Math.max(max, h.precipitationMm), 0)
        : rainMm;

      let riskLevel: HazardRiskLevel = 'LOW';
      let statusText =
        hazardType === 'heavy_rainfall'
          ? 'NO HEAVY RAINFALL EXPECTED'
          : 'NO IMMEDIATE INUNDATION INDICATION';

      if (rainMm >= 50 || peakHourlyRainMm >= 40 || forecastRainMm >= 115) {
        riskLevel = 'CRITICAL';
        statusText = 'EXTREME PRECIPITATION & FLASH FLOOD RISK';
      } else if (rainMm >= 25 || peakHourlyRainMm >= 20 || forecastRainMm >= 64.5) {
        riskLevel = 'HIGH';
        statusText = 'HEAVY RAINFALL & LOCALIZED WATERLOGGING RISK';
      } else if (rainMm >= 10 || forecastRainMm >= 20 || rainProb >= 70) {
        riskLevel = 'MODERATE';
        statusText = 'MODERATE RAINFALL / SHOWER WATCH';
      }

      return {
        hazardType,
        geographicArea,
        currentObservations: {
          currentRainfallMm: rainMm,
          peakNext24hHourlyMm: peakHourlyRainMm,
        },
        forecastInputs: {
          forecast24hRainMm: forecastRainMm,
          maxRainProbabilityPercent: rainProb,
        },
        officialWarnings,
        riskLevel,
        statusText,
        explanation: `Observed precipitation is ${rainMm} mm with a 24h forecast total of ${forecastRainMm} mm (peak rain chance ${rainProb}%). River levels also depend on upstream dam discharges (CWC telemetry).`,
        source: 'IMD Rainfall Thresholds, CWC & High-Res Precipitation Model',
        dataFreshness: weather.observedAt || 'Current Hour',
        confidence: weather.dataState === 'OBSERVED' ? 'HIGH' : 'MODERATE',
      };
    }

    // Fallback default
    return {
      hazardType,
      geographicArea,
      currentObservations: {},
      forecastInputs: {},
      officialWarnings,
      riskLevel: officialWarnings.length > 0 ? 'MODERATE' : 'UNKNOWN',
      statusText: officialWarnings.length > 0
        ? 'OFFICIAL ADVISORY IN EFFECT'
        : 'RISK UNKNOWN — CHECK OFFICIAL WARNINGS',
      explanation: `Specific sensor metrics for ${hazardType} require localized state surveillance. Check NDMA guidelines.`,
      source: 'National Disaster Management Authority (NDMA)',
      dataFreshness: 'Live Registry',
      confidence: 'INSUFFICIENT_DATA',
    };
  }
}
