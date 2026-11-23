import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/foundation.dart';

import 'auth_service.dart';
import 'config.dart';
import 'format.dart';

/// Shows money in the currency of the rider's country: delivery_boys zone → zones/{id}.country_id →
/// countries/{id}.currency_symbol. Falls back to the built-in ₹ (also in the offline demo).
class RiderCurrency {
  RiderCurrency._();

  /// Bumped when the symbol changes, so the app rebuilds amounts already on screen.
  static final ValueNotifier<int> version = ValueNotifier(0);

  static String? _zoneId;

  static Future<void> syncForZone(String? zoneId) async {
    if (AppConfig.useMock || !FirebaseInit.ready || zoneId == null || zoneId.isEmpty || zoneId == _zoneId) return;
    _zoneId = zoneId;
    try {
      final db = FirebaseFirestore.instance;
      final zone = await db.collection('zones').doc(zoneId).get();
      final countryId = '${zone.data()?['country_id'] ?? ''}';
      if (countryId.isEmpty) return;
      final country = await db.collection('countries').doc(countryId).get();
      final symbol = '${country.data()?['currency_symbol'] ?? ''}'.trim();
      if (symbol.isEmpty || symbol == Fmt.currencySymbol) return;
      Fmt.currencySymbol = symbol;
      version.value++;
    } catch (e) {
      _zoneId = null; // retry on the next profile update
      debugPrint('[currency] could not load the rider country currency: $e');
    }
  }
}
