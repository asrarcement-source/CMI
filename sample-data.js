// Sample data for Concrete Mix Intelligence (CMI)
// Defines example aggregates, an example factory brain with mixes, and default settings.
// This file exposes a global constant `SAMPLE_DATA` that can be consumed by ui.js

const SAMPLE_DATA = {
  // A few example raw materials with specific gravity, cost and sieve analysis.
  materials: [
    {
      id: "agg-lentils",
      name: "Lentils 10mm",
      type: "coarse",
      sg: 2.65,
      costPerTon: 8.5,
      passing: {
        "37.5": 100,
        "25": 95,
        "20": 90,
        "14": 40,
        "10": 5,
        "4.75": 0,
        "2.36": 0,
        "1.18": 0,
        "0.60": 0,
        "0.30": 0,
        "0.15": 0
      }
    },
    {
      id: "agg-beans",
      name: "Beans 20mm",
      type: "coarse",
      sg: 2.65,
      costPerTon: 8.0,
      passing: {
        "37.5": 100,
        "25": 100,
        "20": 95,
        "14": 30,
        "10": 5,
        "4.75": 0,
        "2.36": 0,
        "1.18": 0,
        "0.60": 0,
        "0.30": 0,
        "0.15": 0
      }
    },
    {
      id: "agg-dune-sand",
      name: "Dune Sand",
      type: "fine",
      sg: 2.60,
      costPerTon: 7.5,
      passing: {
        "37.5": 100,
        "25": 100,
        "20": 100,
        "14": 100,
        "10": 100,
        "4.75": 90,
        "2.36": 75,
        "1.18": 55,
        "0.60": 40,
        "0.30": 20,
        "0.15": 5
      }
    },
    {
      id: "agg-crusher-sand",
      name: "Crusher Sand",
      type: "fine",
      sg: 2.60,
      costPerTon: 7.0,
      passing: {
        "37.5": 100,
        "25": 100,
        "20": 100,
        "14": 100,
        "10": 100,
        "4.75": 85,
        "2.36": 70,
        "1.18": 50,
        "0.60": 35,
        "0.30": 15,
        "0.15": 5
      }
    }
  ],

  // Example factory brain with a few mixes. These mixes include measured slump and strengths.
  brains: {
    SCC_SAMPLE: {
      mixes: [
        {
          mixId: "SCC1",
          brainCode: "SCC_SAMPLE",
          description: "Self‐compacting concrete – Trial 1",
          cementContent: 400,
          binderType: "OPC",
          wOverB: 0.38,
          pasteVolume: 0.36,
          packingIndex: 0.88,
          maxAggSize: 20,
          spType: "PCE",
          spDosage: 1.0,
          slump: 220,
          f2d: 25,
          f7d: 38,
          f28d: 50,
          f90d: 58,
          densityFresh: 2350
        },
        {
          mixId: "SCC2",
          brainCode: "SCC_SAMPLE",
          description: "Self‐compacting concrete – Trial 2",
          cementContent: 380,
          binderType: "OPC",
          wOverB: 0.40,
          pasteVolume: 0.35,
          packingIndex: 0.87,
          maxAggSize: 20,
          spType: "PCE",
          spDosage: 1.1,
          slump: 210,
          f2d: 24,
          f7d: 37,
          f28d: 48,
          f90d: 56,
          densityFresh: 2340
        },
        {
          mixId: "SCC3",
          brainCode: "SCC_SAMPLE",
          description: "Self‐compacting concrete – Trial 3",
          cementContent: 410,
          binderType: "OPC",
          wOverB: 0.36,
          pasteVolume: 0.37,
          packingIndex: 0.89,
          maxAggSize: 20,
          spType: "PCE",
          spDosage: 0.9,
          slump: 230,
          f2d: 26,
          f7d: 39,
          f28d: 52,
          f90d: 60,
          densityFresh: 2360
        }
      ]
    }
  },

  // Default settings for the example: concrete type and max/min sizes.
  settings: {
    concreteType: "scc",
    dMax: 20,
    dMin: 0.15
  }
};