export interface CarMake {
  name: string;
  models: string[];
}

export const CAR_MAKES: CarMake[] = [
  {
    name: "Abarth",
    models: ["500", "595", "695", "124 Spider"],
  },
  {
    name: "Alfa Romeo",
    models: ["Giulia", "Giulietta", "Stelvio", "Tonale", "147", "156", "159", "MiTo", "4C"],
  },
  {
    name: "Audi",
    models: ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "Q2", "Q3", "Q5", "Q7", "Q8", "TT", "R8", "e-tron", "e-tron GT", "RS3", "RS4", "RS5", "RS6", "RS7", "S3", "S4", "S5", "S6"],
  },
  {
    name: "BMW",
    models: ["Série 1", "Série 2", "Série 3", "Série 4", "Série 5", "Série 6", "Série 7", "Série 8", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "Z4", "M2", "M3", "M4", "M5", "M8", "iX", "i4", "i5", "i7"],
  },
  {
    name: "Citroën",
    models: ["C1", "C2", "C3", "C3 Aircross", "C4", "C4 Picasso", "C5", "C5 Aircross", "C5 X", "C6", "C8", "DS3", "DS4", "DS5", "Berlingo", "SpaceTourer", "Grand C4 Picasso", "C-Elysée", "Ami"],
  },
  {
    name: "Dacia",
    models: ["Sandero", "Logan", "Duster", "Jogger", "Lodgy", "Dokker", "Spring", "Bigster"],
  },
  {
    name: "DS Automobiles",
    models: ["DS 3", "DS 3 Crossback", "DS 4", "DS 7", "DS 7 Crossback", "DS 9"],
  },
  {
    name: "Ferrari",
    models: ["Roma", "Portofino", "SF90", "F8", "812 Superfast", "296 GTB", "Purosangue"],
  },
  {
    name: "Fiat",
    models: ["500", "500X", "500L", "Panda", "Tipo", "Punto", "Doblo", "Ducato", "Freemont", "Bravo", "Stilo"],
  },
  {
    name: "Ford",
    models: ["Fiesta", "Focus", "Mondeo", "Kuga", "Puma", "EcoSport", "Explorer", "Mustang", "Mustang Mach-E", "Galaxy", "S-Max", "Transit", "Ranger", "Tourneo"],
  },
  {
    name: "Honda",
    models: ["Civic", "Jazz", "HR-V", "CR-V", "e", "e:Ny1", "Accord", "NSX", "Legend"],
  },
  {
    name: "Hyundai",
    models: ["i10", "i20", "i30", "i40", "Tucson", "Santa Fe", "Kona", "Ioniq 5", "Ioniq 6", "Nexo", "Bayon"],
  },
  {
    name: "Jaguar",
    models: ["XE", "XF", "XJ", "F-Type", "E-Pace", "F-Pace", "I-Pace"],
  },
  {
    name: "Kia",
    models: ["Picanto", "Rio", "Ceed", "ProCeed", "Sportage", "Sorento", "Stonic", "Niro", "EV6", "EV9", "Xceed"],
  },
  {
    name: "Lamborghini",
    models: ["Huracán", "Urus", "Revuelto"],
  },
  {
    name: "Land Rover",
    models: ["Defender", "Discovery", "Discovery Sport", "Range Rover", "Range Rover Sport", "Range Rover Evoque", "Range Rover Velar", "Freelander"],
  },
  {
    name: "Lexus",
    models: ["CT", "IS", "ES", "GS", "LS", "NX", "RX", "LX", "UX", "RC", "LC"],
  },
  {
    name: "Maserati",
    models: ["Ghibli", "Quattroporte", "Levante", "GranTurismo", "GranCabrio"],
  },
  {
    name: "Mazda",
    models: ["2", "3", "6", "CX-3", "CX-30", "CX-5", "CX-60", "MX-5", "MX-30"],
  },
  {
    name: "Mercedes-Benz",
    models: ["Classe A", "Classe B", "Classe C", "Classe E", "Classe S", "Classe X", "GLA", "GLB", "GLC", "GLE", "GLS", "AMG GT", "EQA", "EQB", "EQC", "EQE", "EQS", "SL", "CLA", "CLS", "V-Klasse", "Sprinter"],
  },
  {
    name: "Mini",
    models: ["One", "Cooper", "Cooper S", "Clubman", "Countryman", "Paceman", "Cabrio", "JCW", "Electric"],
  },
  {
    name: "Mitsubishi",
    models: ["Colt", "Outlander", "Eclipse Cross", "ASX", "L200", "Space Star"],
  },
  {
    name: "Nissan",
    models: ["Micra", "Juke", "Qashqai", "X-Trail", "Leaf", "Ariya", "Navara", "Pulsar", "Note", "370Z", "GT-R"],
  },
  {
    name: "Opel",
    models: ["Corsa", "Astra", "Insignia", "Crossland", "Grandland", "Mokka", "Zafira", "Combo", "Vivaro", "Movano"],
  },
  {
    name: "Peugeot",
    models: ["108", "208", "308", "408", "508", "2008", "3008", "5008", "Rifter", "Traveller", "Expert", "Boxer", "e-208", "e-2008", "e-308"],
  },
  {
    name: "Porsche",
    models: ["911", "718 Cayman", "718 Boxster", "Macan", "Cayenne", "Panamera", "Taycan"],
  },
  {
    name: "Renault",
    models: ["Twingo", "Clio", "Megane", "Laguna", "Espace", "Kadjar", "Captur", "Arkana", "Austral", "Koleos", "Zoe", "Trafic", "Master", "Kangoo", "Express", "Scenic", "R5 E-Tech"],
  },
  {
    name: "Seat",
    models: ["Ibiza", "Leon", "Arona", "Ateca", "Tarraco", "Alhambra", "Mii", "Toledo"],
  },
  {
    name: "Škoda",
    models: ["Fabia", "Scala", "Octavia", "Superb", "Kamiq", "Karoq", "Kodiaq", "Enyaq", "Citigo"],
  },
  {
    name: "Smart",
    models: ["ForTwo", "ForFour", "#1", "#3"],
  },
  {
    name: "Subaru",
    models: ["Impreza", "Legacy", "Outback", "Forester", "XV", "Solterra", "BRZ", "WRX"],
  },
  {
    name: "Suzuki",
    models: ["Alto", "Swift", "Baleno", "Ignis", "Vitara", "S-Cross", "Jimny", "SX4"],
  },
  {
    name: "Tesla",
    models: ["Model 3", "Model Y", "Model S", "Model X", "Cybertruck"],
  },
  {
    name: "Toyota",
    models: ["Aygo", "Yaris", "Corolla", "Camry", "C-HR", "RAV4", "Land Cruiser", "Hilux", "Prius", "bZ4X", "Supra", "GR86", "Proace"],
  },
  {
    name: "Volkswagen",
    models: ["Polo", "Golf", "Jetta", "Passat", "Tiguan", "T-Roc", "T-Cross", "Touareg", "Arteon", "ID.3", "ID.4", "ID.5", "ID.7", "Caddy", "Transporter", "Crafter", "Sharan", "Touran", "Up"],
  },
  {
    name: "Volvo",
    models: ["V40", "V60", "V90", "S60", "S90", "XC40", "XC60", "XC90", "C40 Recharge"],
  },
];

export const CAR_MAKE_NAMES = CAR_MAKES.map((m) => m.name).sort((a, b) =>
  a.localeCompare(b, "fr"),
);

export function getModelsForMake(make: string): string[] {
  return CAR_MAKES.find((m) => m.name === make)?.models ?? [];
}
