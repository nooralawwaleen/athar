var METHODS = {
    uae:       { fajr: 18.2, isha: 18.2, offsets: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
    mwl:       { fajr: 18,   isha: 17 },
    egyptian:  { fajr: 19.5, isha: 17.5 },
    ummalqura: { fajr: 18.5, ishaMinutes: 90, ishaMinutesRamadan: 120 },
    isna:      { fajr: 15,   isha: 15 },
    karachi:   { fajr: 18,   isha: 18 }
  };

  function rad(d) { return d * Math.PI / 180; }
  function deg(r) { return r * 180 / Math.PI; }
  function norm360(d) { return ((d % 360) + 360) % 360; }

  /* Sun declination (deg) + equation of time (minutes) for a Julian day.
     Standard NOAA solar equations. */
  function sunPosition(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = norm360(280.46646 + T * (36000.76983 + 0.0003032 * T));
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    var C = Math.sin(rad(M)) * (1.914602 - T * (0.004817 + 0.000014 * T))
          + Math.sin(rad(2 * M)) * (0.019993 - 0.000101 * T)
          + Math.sin(rad(3 * M)) * 0.000289;
    var lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(125.04 - 1934.136 * T));
    var eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    var eps = eps0 + 0.00256 * Math.cos(rad(125.04 - 1934.136 * T));
    var decl = deg(Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lambda))));
    var y = Math.pow(Math.tan(rad(eps / 2)), 2);
    var eqTime = 4 * deg(y * Math.sin(rad(2 * L0)) - 2 * e * Math.sin(rad(M))
      + 4 * e * y * Math.sin(rad(M)) * Math.cos(rad(2 * L0))
      - 0.5 * y * y * Math.sin(rad(4 * L0)) - 1.25 * e * e * Math.sin(rad(2 * M)));
    return { decl: decl, eqTime: eqTime };
  }

  /* opts: {year, month, day, lat, lng, tzOffset (minutes east of UTC),
            method, madhab ('shafi'|'hanafi'), hijriMonth (1-12, optional)}
     Returns minutes-from-local-midnight (rounded) per event, or null where
     the sun never reaches that altitude (polar day/night). */
  function computePrayerTimes(opts) {
    var method = METHODS[opts.method] || METHODS.uae;
    var lat = opts.lat, lng = opts.lng, tz = opts.tzOffset;
    var dayStartJD = Date.UTC(opts.year, opts.month - 1, opts.day) / 86400000 + 2440587.5;

    function sunAt(localMinutes) {
      return sunPosition(dayStartJD + (localMinutes - tz) / 1440);
    }
    function solarNoon(localMinutes) {
      return 720 - 4 * lng - sunAt(localMinutes).eqTime + tz;
    }
    /* Time the sun crosses `altitude` deg; morning=true before noon.
       Iterates twice so declination/EoT are evaluated near the event. */
    function timeAtAltitude(altitude, morning, guess) {
      var t = guess;
      for (var i = 0; i < 3; i++) {
        var s = sunAt(t);
        var cosH = (Math.sin(rad(altitude)) - Math.sin(rad(lat)) * Math.sin(rad(s.decl)))
                 / (Math.cos(rad(lat)) * Math.cos(rad(s.decl)));
        if (cosH < -1 || cosH > 1) return null;
        var H = deg(Math.acos(cosH));
        t = solarNoon(t) + (morning ? -4 * H : 4 * H);
      }
      return t;
    }
    function asrTime() {
      var factor = opts.madhab === 'hanafi' ? 2 : 1;
      var t = 900;
      for (var i = 0; i < 3; i++) {
        var decl = sunAt(t).decl;
        var altitude = deg(Math.atan(1 / (factor + Math.tan(rad(Math.abs(lat - decl))))));
        var next = timeAtAltitude(altitude, false, t);
        if (next === null) return null;
        t = next;
      }
      return t;
    }

    var sunrise = timeAtAltitude(-0.833, true, 360);
    var sunset  = timeAtAltitude(-0.833, false, 1080);
    var fajr    = timeAtAltitude(-method.fajr, true, 300);
    var isha    = method.ishaMinutes != null ? null
                : timeAtAltitude(-method.isha, false, 1140);

    /* High latitudes: twilight may never end (e.g. London in June).
       Angle-based portion-of-night fallback, as in common prayer apps. */
    var highLat = false;
    if ((fajr === null || (method.ishaMinutes == null && isha === null))
        && sunrise !== null && sunset !== null) {
      highLat = true;
      var night = 1440 - (sunset - sunrise);
      if (fajr === null) fajr = sunrise - (method.fajr / 60) * night;
      if (method.ishaMinutes == null && isha === null) {
        isha = sunset + (method.isha / 60) * night;
      }
    }

    var maghrib = sunset;
    if (method.ishaMinutes != null && maghrib !== null) {
      var mins = (opts.hijriMonth === 9 && method.ishaMinutesRamadan)
        ? method.ishaMinutesRamadan : method.ishaMinutes;
      isha = maghrib + mins;
    }

    var out = {
      fajr: fajr, sunrise: sunrise, dhuhr: solarNoon(720),
      asr: asrTime(), maghrib: maghrib, isha: isha, highLatitude: highLat
    };
    var offsets = method.offsets || {};
    Object.keys(out).forEach(function (k) {
      if (typeof out[k] === 'number') {
        out[k] = Math.round(out[k] + (offsets[k] || 0));
      }
    });
    return out;
  }

  