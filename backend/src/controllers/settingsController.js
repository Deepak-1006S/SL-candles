import SiteSettings from '../models/SiteSettings.js';

export async function getPublicSettings(req, res, next) {
  try {
    const settings = await SiteSettings.getSingleton();
    // Only expose what the storefront needs — never internal admin fields.
    res.json({
      settings: {
        businessName: settings.businessName,
        tagline: settings.tagline,
        contactPhone: settings.contactPhone,
        whatsappNumber: settings.whatsappNumber,
        contactEmail: settings.contactEmail,
        instagramUrl: settings.instagramUrl,
        businessAddress: settings.businessAddress,
        currency: settings.currency,
        shippingCharge: settings.shippingCharge,
        freeShippingThreshold: settings.freeShippingThreshold,
        manualPaymentEnabled: settings.manualPaymentEnabled,
        manualPaymentInstructions: settings.manualPaymentInstructions,
        codEnabled: settings.codEnabled,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminSettings(req, res, next) {
  try {
    const settings = await SiteSettings.getSingleton();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const settings = await SiteSettings.getSingleton();
    Object.assign(settings, req.body);
    await settings.save();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}
