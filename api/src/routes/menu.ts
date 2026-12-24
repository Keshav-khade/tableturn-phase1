
import { Router } from "express";

import { db } from "../prisma/db.js";

import {
  authenticate,
  type AuthenticatedRequest,
} from "../middleware/authenticate.js";

import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(
  authenticate,
  authorize("ADMIN", "HEAD_CHEF")
);

// List menu items for authenticated company
router.get(
  "/",
  async (req: AuthenticatedRequest, res) => {
    try {
      const staff = req.staff;

      if (!staff) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      const items = await db.orm.public.MenuItem
        .where({
          companyId: staff.companyId,
        })
        .all();

      const menuItems = items
        .sort((a, b) => a.sourceRow - b.sourceRow)
        .map(item => ({
          id: item.id,
          itemCode: item.itemCode,
          name: item.name,
          category: item.category,
          sourceRow: item.sourceRow,
          kitchen: item.sourceKitchen,
          timing: item.timing,
          portion: item.portion,
          choices: item.choices,
          isActive: item.isActive,
        }));

      return res.status(200).json({
        total: menuItems.length,
        items: menuItems,
      });

    } catch (error) {
      console.error("Menu list error:", error);

      return res.status(500).json({
        message: "Internal server error",
      });
    }
  }
);

// Individual menu item with outlet prices
router.get(
  "/:id",
  async (req: AuthenticatedRequest, res) => {
    try {
      const staff = req.staff;

      if (!staff) {
        return res.status(401).json({
          message: "Authentication required",
        });
      }

      const menuItemId = Number(req.params.id);

      if (
        !Number.isSafeInteger(menuItemId) ||
        menuItemId <= 0 ||
        menuItemId > 2147483647
      ) {
        return res.status(400).json({
          message: "Invalid menu item ID",
        });
      }

      const companyId = staff.companyId;

      const item = await db.orm.public.MenuItem
        .where({
          id: menuItemId,
          companyId,
        })
        .first();

      if (!item) {
        return res.status(404).json({
          message: "Menu item not found",
        });
      }

      const prices = await db.orm.public.MenuOutlet
        .where({
          companyId,
          menuItemId,
        })
        .all();

      const outlets = await db.orm.public.Outlet
        .where({ companyId })
        .all();

      const stations = await db.orm.public.Station
        .where({ companyId })
        .all();

      const outletMap = new Map(
        outlets.map(outlet => [outlet.id, outlet])
      );

      const stationMap = new Map(
        stations.map(station => [station.id, station])
      );

      const outletPrices = prices.map(price => {
        const outlet = outletMap.get(price.outletId);

        const station =
          price.stationId === null
            ? null
            : stationMap.get(price.stationId);

        return {
          outletId: price.outletId,
          outletCode: outlet?.code ?? null,
          outletName: outlet?.name ?? null,
          stationId: price.stationId,
          kitchenStation: station?.name ?? null,
          stationActive: station?.isActive ?? false,
          pricePaise: price.pricePaise,
          priceINR:
            price.pricePaise === null
              ? null
              : price.pricePaise / 100,
          sourceRate: price.sourceRate,
          isAvailable: price.isAvailable,
        };
      });

      return res.status(200).json({
        item: {
          id: item.id,
          itemCode: item.itemCode,
          name: item.name,
          category: item.category,
          sourceRow: item.sourceRow,
          sourceKitchen: item.sourceKitchen,
          timing: item.timing,
          portion: item.portion,
          choices: item.choices,
          comboItems: item.comboItems,
          gstRate: item.gstRate,
          dailyLimit: item.dailyLimit,
          sourceActive: item.sourceActive,
          isActive: item.isActive,
          outletPrices,
        },
      });

    } catch (error) {
      console.error("Menu detail error:", error);

      return res.status(500).json({
        message: "Internal server error",
      });
    }
  }
);

export default router;
