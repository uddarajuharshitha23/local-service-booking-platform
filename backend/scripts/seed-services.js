require("dotenv").config();
const { getDb } = require("../config/firebaseAdmin");

const examples = {
  "sample-electrician": {
    serviceName: "Home electrical repairs",
    providerName: "Aarav Electrical Services",
    category: "Electricians",
    description: "Safe troubleshooting, light fittings, switches and everyday electrical repairs.",
    location: "Bengaluru",
    price: 799,
    contact: "+91 98765 43210"
  },
  "sample-plumber": {
    serviceName: "Plumbing and leak repair",
    providerName: "ClearFlow Plumbing",
    category: "Plumbers",
    description: "Tap repairs, leak detection, pipe fittings and routine plumbing maintenance.",
    location: "Bengaluru",
    price: 599,
    contact: "+91 98765 43211"
  },
  "sample-tutor": {
    serviceName: "Mathematics tutoring",
    providerName: "Priya Learning Studio",
    category: "Tutors",
    description: "One-to-one maths lessons with a friendly, personalised learning plan.",
    location: "Bengaluru",
    price: 500,
    contact: "+91 98765 43212"
  }
};

async function seed() {
  const db = getDb();
  const batch = db.batch();
  for (const [id, service] of Object.entries(examples)) {
    batch.set(db.collection("services").doc(id), {
      ...service,
      seededExample: true,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  }
  await batch.commit();
  console.log(`Seeded ${Object.keys(examples).length} example services.`);
}

seed().catch((error) => {
  console.error("Could not seed services:", error.message);
  process.exitCode = 1;
});
