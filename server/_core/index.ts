import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { generateCardPDF, generateCardImage } from "../export/cardGenerator";
import { generateCardPDF as generateCardPDFDesign, generateCardImage as generateCardImageDesign } from "../export/cardDesignGenerator";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

export const app = express();

async function setupServer() {
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);

  // Export API endpoints
  app.post("/api/export/card-pdf", async (req, res) => {
    try {
      const { preferences } = req.body;
      let buffer: Buffer;

      if (preferences) {
        buffer = await generateCardPDFDesign(req.body, preferences);
      } else {
        buffer = await generateCardPDF(req.body);
      }

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="invitation.pdf"');
      res.send(buffer);
    } catch (error) {
      console.error("PDF export error:", error);
      res.status(500).json({ error: "Failed to generate PDF" });
    }
  });

  app.post("/api/export/card-image", async (req, res) => {
    try {
      const { preferences } = req.body;
      let buffer: Buffer;
      let contentType = "image/png";
      let filename = "invitation.png";

      if (preferences) {
        const format = preferences.exportFormat || "png";
        buffer = await generateCardImageDesign(req.body, preferences, format as "png" | "jpeg");
        contentType = format === "jpeg" ? "image/jpeg" : "image/png";
        filename = `invitation.${format}`;
      } else {
        buffer = await generateCardImage(req.body);
      }

      res.setHeader("Content-Type", contentType);
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error) {
      console.error("Image export error:", error);
      res.status(500).json({ error: "Failed to generate image" });
    }
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
}

// Initialize the app endpoints
setupServer().catch(console.error);

// Only start the full HTTP server (and Vite/Static serving) if NOT running on Vercel
if (!process.env.VERCEL) {
  async function startLocalServer() {
    const server = createServer(app);
    const { setupVite, serveStatic } = await import("./vite");
    
    // development mode uses Vite, production mode uses static files
    if (process.env.NODE_ENV === "development") {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }

    const preferredPort = parseInt(process.env.PORT || "3000");
    const port = await findAvailablePort(preferredPort);

    if (port !== preferredPort) {
      console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
    }

    server.listen(port, () => {
      console.log(`Server running on http://localhost:${port}/`);
    });
  }

  startLocalServer().catch(console.error);
}
