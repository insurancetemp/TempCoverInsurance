// Supabase Edge Function: dvla-vehicle-lookup
// Required Supabase secret: DVLA_API_KEY
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const apiKey = Deno.env.get("DVLA_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "DVLA lookup is not configured yet. Please enter the vehicle details manually." }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const registrationNumber = String(body?.registrationNumber ?? "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (!registrationNumber || registrationNumber.length < 2 || registrationNumber.length > 8) {
      return new Response(JSON.stringify({ error: "Enter a valid vehicle registration number." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const dvlaResponse = await fetch("https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles", {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({ registrationNumber }),
    });

    const dvlaData = await dvlaResponse.json().catch(() => ({}));

    if (!dvlaResponse.ok) {
      const detail = Array.isArray(dvlaData?.errors)
        ? dvlaData.errors.map((item: { detail?: string; title?: string }) => item.detail || item.title).filter(Boolean).join(" ")
        : "";
      const message = dvlaResponse.status === 404
        ? "DVLA could not find a vehicle with that registration."
        : dvlaResponse.status === 400
          ? "The registration number format was not accepted. Check it and try again."
          : dvlaResponse.status === 429
            ? "DVLA is receiving too many requests. Please wait a moment and try again."
            : "The DVLA vehicle lookup is temporarily unavailable. Please enter the details manually.";
      return new Response(JSON.stringify({ error: detail || message }), {
        status: dvlaResponse.status === 429 ? 429 : 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      registrationNumber: dvlaData.registrationNumber ?? registrationNumber,
      make: dvlaData.make ?? "",
      year: dvlaData.yearOfManufacture ?? dvlaData.yearOfFirstRegistration ?? "",
      colour: dvlaData.colour ?? "",
      fuelType: dvlaData.fuelType ?? "",
      taxStatus: dvlaData.taxStatus ?? "",
      motStatus: dvlaData.motStatus ?? "",
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("DVLA lookup error:", error);
    return new Response(JSON.stringify({ error: "Vehicle lookup failed. Please enter the details manually." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
