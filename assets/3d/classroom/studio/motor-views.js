/* ENG-EMT-001 · studio/motor-views.js · LESSON-MCH-01 only
   Four ways to see the motor on the 3D Machine tab, chosen with a switch: "Hands-on motor | Live 3D model | Complete picture |
   Exploded picture". The hands-on motor comes from studio/motor-hands.js and is what the tab opens on. Each picture has numbered
   markers, a part list, a close-up and a "Find the parts" practice. A part then opens the matching live view, ready for the
   learner's own prediction.

   The stored first value of rigView stays 'live'. The whiteboard, a review pin and the second view all rely on that. enter() below
   chooses the hands-on motor when the learner opens the tab without a board point and has not already picked a view.

   Loaded as an extra file by shell/course.js, before labs/mch-01.js, which calls ECD.motorViews.attach('mch-01').
   If this file is missing, the lesson opens exactly as it did before. studio/motor-views.css holds the styles.

   Rules this file keeps:
   - The words name each part and its job. They never say which parts move, because the live activity asks that.
   - It never writes a prediction, a reveal or an answer. guess, guessFor, guessAt, shownFor and answers belong to the live lesson.
   - While "Find the parts" is open, no marker or control names a part until the learner has chosen a marker.
   - The pictures are illustrations. They carry no rating and no strip-down order. */
(function (root) {
  'use strict';
  var ECD = root.ECD = root.ECD || {}, NS = 'http://www.w3.org/2000/svg';
  var GW = 1600, GH = 900; // the grid the outlines are measured on. Both pictures are 16:9
  var BAR = 32, RAIL = 50, PIN = 44, WIDE = 600; // CSS pixels. Below WIDE the markers sit in a row above and a row below the picture

  /* ---------- the parts ----------
     n        marker number, the same in both pictures
     look     what the marker points at, in neutral words. A screen reader gets this while the names are hidden
     predict  the live part to open and a layer that shows it. Only parts the live activity asks about have one */
  var PARTS = [
    { id: 'cowl', n: 1, name: 'Fan cowl', look: 'large silver cover with a mesh end', what: 'Covers the fan and keeps hands away from it. Air enters through the openings at the end and is guided along the housing.' },
    { id: 'fan', n: 2, name: 'Fan', look: 'dark disc with blades', what: 'Pushes cooling air along the ribs of the housing. It sits under the cowl, at the end away from the load.' },
    { id: 'shieldN', n: 3, name: 'End shield, fan end', look: 'flat grey disc with a round hole', what: 'Closes the fan end of the housing and holds the bearing in line with the stator.' },
    { id: 'bearN', n: 4, name: 'Bearing, fan end', look: 'small polished ring, left of the ribbed body', what: 'One of two bearings. They carry the weight of the rotor and shaft and keep the rotor centred, so it does not touch the stator.' },
    { id: 'housing', n: 5, name: 'Housing', look: 'ribbed body on two feet', what: 'Holds the stator and protects the parts inside. The ribs give the heat more surface to leave from. The feet bolt to the base.', predict: { piece: 'housing', peel: 'cover' } },
    { id: 'box', n: 6, name: 'Terminal box', look: 'square box and lid', what: 'The supply cables connect to the stator windings in here, under the lid.' },
    { id: 'stator', n: 7, name: 'Stator', look: 'hollow steel cylinder with copper at both ends', what: 'A core of thin steel sheets with three windings in its slots. In the motor shown here they are copper. The copper you can see is where they loop from slot to slot. Three-phase current in them makes the magnetic field.', predict: { piece: 'stator', peel: 'cut' } },
    { id: 'rotor', n: 8, name: 'Rotor', look: 'polished steel cylinder with a ring at its end', what: 'An iron core with a squirrel cage of aluminium bars and end rings. The cage is die-cast: molten aluminium is forced into the core’s slots and sets. The bars sit inside, so the exploded picture mostly shows the core and one ring. Some other motors use copper.', predict: { piece: 'rotor', peel: 'cut' } },
    { id: 'shaft', n: 9, name: 'Shaft', look: 'stepped steel bar through the polished cylinder', what: 'The steel bar through the middle of the rotor. The end that comes out through the end shield is the drive end, where the load connects.', predict: { piece: 'shaft', peel: 'rotor' } },
    { id: 'bearD', n: 10, name: 'Bearing, drive end', look: 'small polished ring, near the right end', what: 'The second bearing, at the end that drives the load. Together the two bearings keep the rotor centred, so the air gap stays even.' },
    { id: 'shieldD', n: 11, name: 'End shield, drive end', look: 'dark dished ring at the right end', what: 'Closes the drive end of the housing and holds the bearing. The shaft comes out through its centre.' }
  ];
  // A space, so it has no marker in either picture.
  var GAP = { id: 'gap', n: 0, name: 'Air gap', what: 'A space, not a part, so it has no number. It is the narrow space between the stator and the rotor once the motor is together. The complete picture hides it, and in the exploded picture the rotor is drawn out.', predict: { piece: 'gap', peel: 'cut' } };
  // Every other part opens the live motor pulled apart, with its labels on.
  var APART = { peel: 'cover', rigExploded: true, rigLabels: true };

  // Practice order. ok lists every marker that answers the question.
  var FIND = [
    { ask: 'stator', ok: ['stator'], hint: 'Look for copper windings in a steel core.' },
    { ask: 'fan', ok: ['fan'], hint: 'Look for blades.' },
    { ask: 'rotor', ok: ['rotor'], hint: 'Look for the solid cylinder that fits inside the stator.' },
    { ask: 'bearing', article: 'a', ok: ['bearN', 'bearD'], hint: 'Look for a small polished ring. There are two, and either one is right.' },
    { ask: 'shaft', ok: ['shaft'], hint: 'Look for the long steel bar that the load connects to.' },
    { ask: 'housing', ok: ['housing'], hint: 'Look for cooling ribs and feet.' }
  ];

  /* ---------- the two pictures ----------
     area   outline of what can be seen of each part. at: where its leader ends. pin: where its marker sits on a wide picture.
     Outlines were measured from the Blender scenes that made the pictures, through the same camera, so they follow the render.
     The rear end of the shaft is part of the rotor in that scene. It is given to the shaft here. */
  var VIEWS = {
    complete: {
      name: 'Complete picture', src: 'assets/ENG-EMT-001_RunPod_Motor_1080p.webp', wide: 1920,
      alt: 'Rendered picture of a complete three-phase induction motor: a ribbed housing on feet, a terminal box on top, a fan cowl at the left end, and an end shield with the shaft coming out at the right end.',
      at: { cowl: [470, 400], housing: [690, 520], box: [930, 150], shaft: [1160, 555], shieldD: [1120, 385] },
      pin: { cowl: [215, 300], housing: [300, 790], box: [1230, 95], shaft: [1400, 640], shieldD: [1370, 330] },
      area: {
        cowl: ['573 187 596 188 627 196 659 202 667 205 699 211 707 214 721 216 721 220 714 218 706 219 699 217 684 219 667 224 648 233 647 235 645 235 644 237 630 245 624 252 622 252 617 258 615 258 611 262 611 264 595 280 595 282 583 296 578 306 574 310 573 314 569 318 554 348 554 351 545 370 537 394 529 426 522 478 522 522 527 563 533 587 535 589 541 609 550 627 552 628 552 630 554 631 562 645 566 649 570 649 582 644 587 644 593 659 593 663 586 676 582 677 578 675 573 675 565 672 560 672 556 670 551 670 547 668 542 668 538 666 533 666 529 664 524 664 516 661 511 661 487 655 465 645 455 636 449 633 446 630 446 628 435 618 435 616 433 615 433 613 421 597 420 593 418 592 417 588 415 587 414 583 412 582 411 578 409 577 408 573 406 572 405 568 403 567 402 563 400 562 399 558 397 557 396 553 394 552 393 548 391 547 390 543 388 542 387 538 385 537 384 533 382 532 374 517 364 488 359 449 362 398 371 361 377 344 379 342 379 339 381 337 381 334 393 310 399 303 404 293 416 280 416 278 440 257 442 257 458 245 462 244 463 242 465 242 466 240 468 240 469 238 471 238 472 236 474 236 475 234 477 234 478 232 480 232 481 230 483 230 484 228 486 228 487 226 489 226 490 224 492 224 493 222 495 222 496 220 498 220 499 218 501 218 502 216 504 216 520 204 547 192'],
        housing: ['788 191 791 254 803 263 810 266 811 273 816 273 842 280 847 280 851 282 856 282 860 284 865 284 869 286 874 286 891 291 896 291 900 293 905 293 909 295 944 302 956 298 958 296 1050 266 1052 281 1067 285 1077 325 1087 321 1094 321 1098 323 1107 324 1110 326 1086 335 1077 330 1073 330 1058 325 1037 323 1022 325 1003 331 1000 334 988 339 980 346 978 346 976 349 974 349 972 352 970 352 950 372 950 374 945 378 945 380 941 384 912 393 909 396 903 410 901 411 901 460 894 478 888 502 881 552 881 591 884 617 893 653 901 670 901 718 910 727 910 729 926 733 951 724 956 727 980 733 998 734 1012 731 1040 731 1038 735 1029 733 1025 742 1015 740 1011 748 1001 746 999 752 997 753 987 751 984 757 973 755 971 760 959 758 957 762 945 760 943 764 921 759 919 763 919 775 919 791 916 791 905 796 891 793 875 799 875 806 859 811 855 809 850 809 815 800 810 800 806 798 801 798 766 789 761 789 726 780 721 780 717 778 712 778 708 776 703 776 677 769 672 769 668 767 663 767 637 760 632 760 628 758 623 758 619 756 614 756 588 749 583 749 579 747 574 747 570 745 565 745 548 740 543 740 539 738 534 738 530 736 495 729 496 699 553 680 559 680 582 686 589 672 589 669 593 663 593 659 587 644 582 644 570 649 566 649 562 645 562 643 560 642 552 628 550 627 541 609 539 600 533 587 527 563 523 537 522 478 529 426 537 394 545 370 552 356 554 348 569 318 573 314 574 310 578 306 583 296 586 294 586 292 589 290 589 288 592 286 595 280 599 277 599 275 611 264 611 262 615 258 617 258 622 252 624 252 630 245 632 245 648 233 667 224 684 219 702 217 706 219 714 218 721 220 721 217 723 215 735 218 736 214 744 216 755 214 759 216 789 222 786 212 786 198','1134 677 1140 677 1158 682 1158 710 1145 715 1128 713 1123 716 1114 718 1113 725 1106 727 1100 730 1085 728 1083 727 1083 719 1099 711 1106 704 1112 701 1131 682 1131 680'],
        box: ['950 110 955 110 959 112 964 112 999 121 1004 121 1008 123 1013 123 1017 125 1066 135 1067 144 1081 146 1091 150 1091 171 1082 174 1080 180 1078 243 1073 248 1068 250 1066 253 1061 255 1059 258 1050 260 1050 266 958 296 956 298 944 302 919 297 874 286 869 286 865 284 860 284 856 282 851 282 847 280 842 280 834 277 811 273 810 266 794 257 791 254 789 191 787 184 778 182 778 160 796 154 796 146 798 145 890 115 898 111 909 114 916 114 922 112 941 114'],
        shaft: ['1093 508 1108 511 1109 513 1113 514 1115 518 1124 519 1128 521 1136 521 1142 518 1146 518 1159 522 1164 522 1168 524 1217 534 1217 541 1223 542 1227 546 1231 554 1232 576 1230 583 1224 594 1216 602 1212 604 1206 604 1176 598 1172 596 1167 596 1163 594 1158 594 1141 589 1136 589 1132 587 1127 587 1123 585 1118 585 1105 581 1088 583 1084 581 1079 581 1078 579 1074 578 1074 576 1070 573 1066 561 1066 544 1068 535 1076 519 1083 512'],
        shieldD: ['1036 323 1058 325 1073 330 1077 330 1085 335 1110 326 1128 329 1139 341 1140 348 1138 354 1138 367 1140 367 1144 372 1146 372 1150 377 1153 378 1153 380 1159 385 1159 387 1163 390 1167 397 1177 399 1186 419 1186 422 1182 425 1182 430 1187 444 1192 474 1192 528 1186 528 1146 518 1142 518 1136 521 1128 521 1124 519 1115 518 1114 515 1109 513 1108 511 1093 508 1083 512 1076 519 1067 539 1067 565 1070 570 1070 573 1074 576 1074 578 1078 579 1079 581 1084 581 1088 583 1105 581 1118 585 1123 585 1127 587 1176 597 1173 610 1170 614 1164 631 1162 632 1156 646 1154 647 1152 653 1150 654 1142 668 1131 680 1131 682 1126 686 1112 701 1106 704 1103 708 1093 713 1092 715 1084 718 1083 728 1067 734 1061 734 1048 730 1035 732 1012 731 998 734 980 733 956 727 952 724 926 733 910 729 910 727 901 718 901 670 894 656 893 649 889 640 884 617 881 591 881 552 884 524 894 478 901 460 901 411 903 410 909 396 912 393 941 384 945 380 945 378 950 374 950 372 970 352 972 352 974 349 976 349 978 346 980 346 988 339 1000 334 1003 331 1022 325']
      }
    },
    exploded: {
      name: 'Exploded picture', src: 'assets/ENG-EMT-001_RunPod_Exploded_4K.webp', wide: 3840,
      alt: 'Rendered picture of the same motor with its parts spaced out in a line, from the lower left to the upper right.',
      at: { cowl: [165, 660], fan: [336, 655], shieldN: [464, 515], bearN: [570, 524], housing: [745, 510], box: [735, 252], stator: [930, 375], rotor: [1112, 290], shaft: [1216, 250], bearD: [1307, 207], shieldD: [1408, 225] },
      pin: { cowl: [125, 510], fan: [345, 785], shieldN: [440, 385], bearN: [560, 715], housing: [755, 715], box: [610, 160], stator: [960, 590], rotor: [1040, 120], shaft: [1240, 430], bearD: [1225, 80], shieldD: [1425, 385] },
      area: {
        cowl: ['138 610 149 610 165 617 172 624 174 624 189 641 189 643 197 653 201 663 203 664 203 667 209 678 216 701 219 728 218 741 215 752 210 761 205 766 193 772 190 772 190 776 188 777 183 775 174 780 159 785 155 788 138 788 100 776 91 771 89 768 87 768 80 761 80 759 77 757 77 755 72 750 70 744 68 743 60 724 56 706 57 682 77 640 87 631 113 621 114 617 116 616 120 618'],
        fan: ['306 566 316 567 324 571 339 585 339 587 342 589 342 591 346 595 347 599 349 600 353 608 360 628 362 639 362 659 357 673 352 678 343 681 339 680 335 683 333 683 330 677 328 677 327 675 311 677 309 657 307 656 307 654 304 651 289 650 289 647 291 646 297 635 293 628 291 617 289 615 286 615 290 614 288 606 288 591 281 584 281 582 290 582 293 574 298 569'],
        shieldN: ['461 488 472 488 482 492 483 494 488 496 502 510 502 512 505 514 505 516 511 523 512 527 514 528 525 554 530 579 530 594 528 605 526 607 525 612 518 620 506 624 492 624 481 618 479 615 477 615 467 605 467 603 463 600 463 598 456 589 454 575 448 562 441 554 438 539 439 510 446 496'],
        bearN: ['553 501 560 502 567 508 567 510 573 518 576 528 576 540 574 544 567 548 561 549 556 549 548 542 548 540 543 534 539 520 539 513 541 507'],
        housing: ['750 358 780 379 781 390 786 391 789 401 798 409 800 409 805 420 805 434 810 441 808 445 811 448 810 454 812 456 811 461 813 469 813 477 811 477 811 479 813 483 811 484 812 490 810 491 812 495 809 496 811 499 811 501 808 502 809 507 805 508 803 510 803 513 797 515 797 517 801 524 801 527 803 527 816 537 816 547 806 550 802 553 787 558 783 561 780 561 776 564 761 569 757 572 754 572 750 575 742 577 738 580 735 580 731 583 723 585 719 588 716 588 712 591 704 593 685 602 679 600 678 596 676 596 671 591 667 591 663 588 663 578 668 577 670 575 677 573 675 567 669 570 663 568 657 570 655 570 654 568 650 569 649 566 646 567 644 564 641 564 639 561 636 561 635 558 632 558 631 555 627 553 625 549 622 548 622 546 616 541 615 538 602 543 597 539 595 535 593 535 591 532 585 531 582 528 582 519 585 519 595 514 594 498 592 495 587 470 587 443 589 442 589 436 591 436 590 432 593 431 592 427 594 426 594 422 598 417 603 416 605 414 611 415 612 410 623 406 625 402 628 402 632 399 635 399 651 391 659 389 677 380 685 378 694 372 698 372 719 362 725 361 730 366 734 366'],
        box: ['741 226 745 227 748 230 751 229 752 231 754 231 756 234 761 236 775 248 784 253 785 257 791 261 791 270 749 287 750 290 752 290 754 293 759 295 761 298 763 298 765 301 767 301 769 304 774 306 776 309 778 309 780 312 782 312 784 315 788 317 787 339 786 342 780 344 780 346 777 348 774 348 758 356 743 361 739 364 731 366 725 361 723 361 721 358 719 358 717 355 715 355 713 352 708 350 706 347 704 347 702 344 700 344 698 341 696 341 694 337 692 337 685 331 684 307 693 304 697 301 700 301 702 299 705 299 709 296 712 296 716 293 719 293 723 290 717 287 707 278 702 276 692 267 687 265 685 262 683 262 681 260 681 251 689 248 689 245 691 244 694 244 705 238 713 236 724 230 727 230 729 228 735 229'],
        stator: ['908 300 937 301 941 303 944 308 951 309 955 313 956 318 967 326 969 336 977 343 978 356 984 362 983 375 987 380 987 387 984 392 986 402 985 405 981 408 981 413 979 417 973 423 971 423 970 426 964 432 884 465 856 463 852 460 851 457 841 454 839 451 839 447 836 444 829 441 827 437 827 431 822 425 819 424 817 420 817 410 811 404 810 401 811 388 807 383 807 379 810 374 808 364 809 360 813 357 813 352 815 348 822 341 824 341 824 339 830 333'],
        rotor: ['1137 234 1143 234 1152 239 1158 238 1158 245 1163 249 1164 252 1168 252 1175 259 1180 273 1177 284 1178 287 1181 290 1183 290 1178 293 1178 302 1175 308 1176 310 1174 310 1163 320 1157 321 1153 324 1145 326 1141 329 1126 334 1122 337 1107 342 1091 350 1076 351 1069 348 1068 346 1062 347 1062 341 1059 339 1059 337 1057 336 1058 334 1064 333 1065 331 1067 331 1068 329 1070 329 1071 327 1085 319 1085 301 1077 292 1077 290 1075 288 1072 288 1051 297 1045 302 1042 302 1042 298 1039 297 1037 294 1041 293 1042 291 1042 282 1045 275 1058 265 1061 265 1065 262 1068 262 1084 254 1092 252 1110 243 1118 241 1124 237'],
        shaft: ['1072 288 1075 288 1085 301 1085 319 1083 319 1082 321 1080 321 1064 333 1056 335 1055 332 1051 331 1040 337 1033 336 1020 342 1016 344 1009 343 1004 334 1004 327 1007 324 1010 324 1014 321 1026 317 1027 313 1034 311 1038 308 1041 308 1043 302 1050 299 1051 297','1244 223 1249 223 1256 229 1258 235 1258 240 1256 244 1216 260 1215 263 1199 269 1194 276 1191 276 1179 282 1179 280 1180 273 1175 259 1171 254 1164 251 1167 251 1181 244 1190 245 1202 239 1209 239 1213 236 1221 234'],
        bearD: ['1288 186 1296 186 1307 195 1307 197 1309 198 1314 207 1317 217 1317 232 1315 236 1312 239 1300 243 1294 244 1283 236 1275 222 1272 212 1273 195 1275 194 1275 192'],
        shieldD: ['1343 103 1352 108 1354 111 1358 112 1365 109 1378 109 1386 111 1388 113 1393 112 1395 115 1398 116 1398 120 1400 120 1411 132 1411 134 1419 144 1428 165 1430 165 1433 173 1432 179 1435 189 1435 213 1430 227 1427 229 1427 231 1425 231 1425 233 1420 238 1416 239 1416 248 1415 255 1409 258 1405 258 1397 251 1388 251 1376 246 1368 239 1366 239 1354 226 1354 224 1351 222 1347 214 1345 214 1337 207 1335 202 1335 188 1331 179 1328 163 1328 140 1332 126 1335 123 1335 107']
      }
    }
  };

  function part(id) { return id === 'gap' ? GAP : PARTS.find(function (p) { return p.id === id; }) || null; }
  function seen(view, id) { return !!VIEWS[view] && Object.hasOwn(VIEWS[view].area, id); }
  function partsOf(view) { return PARTS.filter(function (p) { return seen(view, p.id); }); }
  var points = {}; // outlines as number pairs, worked out once
  function shapes(view, id) {
    var key = view + '/' + id;
    return points[key] || (points[key] = VIEWS[view].area[id].map(function (text) {
      var n = text.split(' ').map(Number), out = [];
      for (var i = 0; i < n.length; i += 2) out.push([n[i], n[i + 1]]);
      return out;
    }));
  }
  function inside(poly, x, y) {
    for (var i = 0, j = poly.length - 1, hit = false; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }
  function box(view, id) {
    var all = [].concat.apply([], shapes(view, id)), xs = all.map(function (p) { return p[0]; }), ys = all.map(function (p) { return p[1]; });
    return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)];
  }
  // The part under a point on the picture, or ''. slack is how far off a small part a finger may land. x, y and slack use the outline grid.
  function hit(view, x, y, slack) {
    var ids = partsOf(view).map(function (p) { return p.id; }), found = ids.filter(function (id) { return shapes(view, id).some(function (s) { return inside(s, x, y); }); });
    if (found.length) return found[0];
    var best = '', near = slack || 0;
    ids.forEach(function (id) {
      shapes(view, id).forEach(function (s) { s.forEach(function (p) { var d = Math.hypot(p[0] - x, p[1] - y); if (d < near) { near = d; best = id; } }); });
    });
    return best;
  }

  /* ---------- where everything goes, in CSS pixels, for a stage of width w ---------- */
  // Spreads markers along a row, at least a marker apart, as near as possible to the parts they name.
  function spread(want, lo, hi) {
    var gap = Math.min(PIN + 2, (hi - lo) / Math.max(1, want.length - 1)), x = want.slice(), i;
    for (i = 0; i < x.length; i++) x[i] = Math.max(x[i], i ? x[i - 1] + gap : lo);
    for (i = x.length - 1; i >= 0; i--) x[i] = Math.min(x[i], i < x.length - 1 ? x[i + 1] - gap : hi);
    return x;
  }
  function layout(view, w) {
    var v = VIEWS[view], h = w * GH / GW, k = w / GW, rails = w < WIDE, top = rails ? BAR + RAIL : 0, list = partsOf(view);
    var pins = list.map(function (p) { var a = v.at[p.id], b = v.pin[p.id]; return { id: p.id, x: b[0] * k, y: b[1] * k, ax: a[0] * k, ay: top + a[1] * k }; });
    if (rails) [0, 1].forEach(function (row) {
      var mine = pins.filter(function (p) { return (v.pin[p.id][1] > v.at[p.id][1] ? 1 : 0) === row; }).sort(function (a, b) { return a.ax - b.ax; });
      spread(mine.map(function (p) { return p.ax; }), PIN / 2, w - PIN / 2).forEach(function (x, i) { mine[i].x = x; mine[i].y = row ? top + h + RAIL / 2 : BAR + RAIL / 2; });
    });
    return { rails: rails, top: top, width: w, height: rails ? top + h + RAIL : h, picture: h, pins: pins };
  }
  // Close-up: scale and shift of the picture so the part fills most of the stage. The picture is never enlarged past its own pixels.
  function closeUp(view, id, w) {
    var l = layout(view, w), b = box(view, id), k = w / GW, H = l.height, most = Math.max(1.6, VIEWS[view].wide / w);
    var s = Math.max(1.3, Math.min(most, 0.6 * w / ((b[2] - b[0]) * k), 0.6 * H / ((b[3] - b[1]) * k)));
    function place(mid, size, room) { return size >= room ? Math.max(room - size, Math.min(0, room / 2 - mid)) : (room - size) / 2; }
    return { s: s, x: place((b[0] + b[2]) / 2 * k * s, w * s, w), y: place((b[1] + b[3]) / 2 * k * s, l.picture * s, H) };
  }

  /* ---------- state changes, as plain patches ---------- */
  var START = { rigView: 'live', rigPicked: false, rigPart: '', rigClose: false, findStep: 0, findPick: '' }; // rigPicked: the learner chose the view. findStep: 0 off, 1 to 6 a question, 7 finished
  function known(view) { return !!VIEWS[view] || (view === 'hands' && !!ECD.motorHands); }
  function open(view) { return { rigView: known(view) ? view : 'live', rigPicked: true, rigClose: false, playing: false }; }
  function enter(s) { return s.rigPicked || !known('hands') ? null : { rigView: 'hands', playing: false }; }
  function choose(s, id) { // a part inside the closed motor opens the exploded picture, which shows it
    var view = id !== 'gap' && !seen(s.rigView, id) ? 'exploded' : s.rigView, same = s.rigPart === id && view === s.rigView && !finding(s);
    return { rigView: view, rigPart: same ? '' : id, rigClose: !same && id !== 'gap' && s.rigClose, findPick: '' };
  }
  function finding(s) { return s.rigView === 'exploded' && s.findStep > 0 && s.findStep <= FIND.length; }
  function finished(s) { return s.rigView === 'exploded' && s.findStep > FIND.length; }
  function question(s) { return FIND[s.findStep - 1] || null; }
  function marked(s) { return finding(s) && s.findPick && s.findPick === s.rigPart ? { ok: question(s).ok.indexOf(s.findPick) >= 0 } : null; }
  function goTo(step) { return { rigView: 'exploded', findStep: step, findPick: '', rigPart: '', rigClose: false }; }
  function next(s, way) { // the marker before or after this one, in number order
    var ids = partsOf(s.rigView).map(function (p) { return p.id; }), at = ids.indexOf(s.rigPart);
    return ids[at < 0 ? (way > 0 ? 0 : ids.length - 1) : (at + way + ids.length) % ids.length];
  }
  function toLive(id) { var p = part(id); return Object.assign({ rigView: 'live', rigPicked: true, rigClose: false, playing: false, rigExploded: false }, p && p.predict || APART); }

  /* ================= the page ================= */
  var NOTE = 'This is a still picture made for teaching, not the live 3D model. The parts are spaced out for viewing. It is not a strip-down order or a service guide, the inside is simplified, and the picture carries no nameplate or ratings.';
  var NOTE_WHOLE = 'This is a still picture made for teaching, not the live 3D model. It carries no nameplate or ratings. The training nameplate is on the live model.';

  function svg(tag, attrs, parent) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.append(el);
    return el;
  }
  function press(el, on) { ECD.ui.setAttr(el, 'aria-pressed', String(on)); }

  // The switch at the top of the 3D Machine tab.
  function buildSwitch(store) {
    var h = ECD.h, list = [['hands', 'Hands-on', ' motor'], ['live', 'Live 3D', ' model'], ['complete', 'Complete', ' picture'], ['exploded', 'Exploded', ' picture']].filter(function (x) { return x[0] === 'live' || known(x[0]); });
    var buttons = list.map(function (x) {
      return h('button', { type: 'button', 'data-mv-view': x[0], 'aria-pressed': 'false', on: { click: function () { store.set(open(x[0])); } } }, x[1], h('span', { text: x[2] }));
    });
    return {
      el: h('div', { class: 'mv-switch', role: 'group', 'aria-label': 'Choose how to see the motor' }, buttons),
      live: buttons.find(function (b) { return b.dataset.mvView === 'live'; }),
      sync: function (s) { buttons.forEach(function (b) { press(b, b.dataset.mvView === s.rigView); }); }
    };
  }

  // One picture with its markers. pick(id) is called for a marker or a tap on the part itself.
  function buildStage(view, pick) {
    var h = ECD.h, v = VIEWS[view], list = partsOf(view), now = null, width = 0;
    var picture = h('img', { alt: v.alt, draggable: 'false', decoding: 'async', width: v.wide, height: v.wide * 9 / 16 });
    var over = svg('svg', { viewBox: '0 0 ' + GW + ' ' + GH, 'aria-hidden': 'true', focusable: 'false' });
    var shade = svg('path', { class: 'mv-shade', 'fill-rule': 'evenodd' }, over), edge = svg('path', { class: 'mv-edge' }, over);
    var world = h('div', { class: 'mv-world' }, picture, over);
    var lines = svg('svg', { class: 'mv-lines', 'aria-hidden': 'true', focusable: 'false' });
    var tag = h('p', { class: 'mv-tag', 'aria-hidden': 'true' }), missing = h('p', { class: 'mv-missing', role: 'alert', hidden: true, text: 'This picture is missing. Copy the whole course folder again. The part names and the live 3D model still work.' });
    var marks = list.map(function (p) {
      var line = svg('path', {}, lines), dot = svg('circle', { r: 4 }, lines);
      var b = h('button', { type: 'button', class: 'mv-pin', 'data-mv-pin': String(p.n), 'aria-pressed': 'false', on: { click: function () { pick(p.id); } } }, h('span', { text: String(p.n) }));
      return { part: p, line: line, dot: dot, button: b };
    });
    var stage = h('div', { class: 'mv-stage' }, world, lines, h('p', { class: 'mv-badge' }, 'Still ', h('span', { text: 'teaching ' }), 'picture'), tag, h('div', { class: 'mv-pins', role: 'group', 'aria-label': 'Numbered markers' }, marks.map(function (m) { return m.button; })), missing);
    picture.addEventListener('error', function () { stage.classList.add('mv-off'); missing.hidden = false; });
    // The picture itself takes a tap as well. The markers and the list do the same for a keyboard or screen reader.
    world.addEventListener('click', function (e) {
      var r = world.getBoundingClientRect(), id = r.width && hit(view, (e.clientX - r.left) / r.width * GW, (e.clientY - r.top) / r.height * GH, 14 / r.width * GW);
      if (id) pick(id);
    });

    function place() {
      if (!width || !now) return;
      var l = layout(view, width), close = now.rigClose && seen(view, now.rigPart), z = close ? closeUp(view, now.rigPart, width) : { s: 1, x: 0, y: l.top };
      stage.style.height = l.height + 'px';
      stage.classList.toggle('mv-rails', l.rails);
      stage.classList.toggle('mv-close', !!close);
      world.style.transform = 'translate(' + z.x.toFixed(2) + 'px,' + z.y.toFixed(2) + 'px) scale(' + z.s.toFixed(4) + ')';
      edge.style.strokeWidth = (2.5 / z.s).toFixed(3) + 'px'; // the same line on screen at any close-up
      lines.setAttribute('viewBox', '0 0 ' + l.width + ' ' + l.height);
      l.pins.forEach(function (p, i) {
        var m = marks[i];
        m.button.style.left = p.x.toFixed(1) + 'px'; m.button.style.top = p.y.toFixed(1) + 'px';
        m.line.setAttribute('d', 'M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + 'L' + p.ax.toFixed(1) + ' ' + p.ay.toFixed(1));
        m.dot.setAttribute('cx', p.ax.toFixed(1)); m.dot.setAttribute('cy', p.ay.toFixed(1));
      });
    }
    var watch = new root.ResizeObserver(function () {
      var w = stage.clientWidth;
      if (!w || Math.abs(w - width) < 0.5) return;
      width = w;
      place();
    });
    watch.observe(stage);

    return {
      el: stage,
      sync: function (s) {
        var ask = finding(s) && !marked(s) ? 'Find ' + asked(question(s)) : '', on = seen(view, s.rigPart) ? s.rigPart : '', p = on && part(on);
        now = s;
        if (!picture.getAttribute('src')) picture.setAttribute('src', v.src); // loaded when it is first shown
        var d = on ? shapes(view, on).map(function (poly) { return 'M' + poly.map(function (q) { return q.join(' '); }).join('L') + 'Z'; }).join('') : '';
        shade.setAttribute('d', on ? 'M0 0H' + GW + 'V' + GH + 'H0Z' + d : '');
        edge.setAttribute('d', d);
        marks.forEach(function (m) {
          var chosen = m.part.id === on;
          press(m.button, chosen);
          ECD.ui.setAttr(m.button, 'aria-label', finding(s) ? 'Marker ' + m.part.n + ': ' + m.part.look : m.part.n + ', ' + m.part.name);
          [m.line, m.dot].forEach(function (x) { x.setAttribute('class', chosen ? 'on' : ''); });
        });
        var words = ask || (p ? p.n + '  ' + p.name : ''); // the question stays on the picture until a marker is chosen
        if (tag.textContent !== words) tag.textContent = words;
        tag.hidden = !words;
        stage.classList.toggle('mv-calm', !!s.stepMode);
        place();
      },
      dispose: function () { watch.disconnect(); }
    };
  }

  // The words beside the pictures: the chosen part, the part list and the practice.
  function buildSide(store, act) {
    var h = ECD.h, button = ECD.button, shown = '';
    var head = h('h2'), text = h('p'), more = h('p', { class: 'hint' }), result = h('p', { class: 'feedback mv-result', role: 'status' });
    var about = h('div', { class: 'mv-about', 'aria-live': 'polite' }, head, text, more);
    var predict = button('Predict it in live 3D', function () { act.live(); }, { class: 'main', 'data-mv-act': 'live' });
    var find = button('Find the parts', function () { store.set(goTo(1)); act.focus('pin'); }, { 'data-mv-act': 'find' });
    var actions = h('div', { class: 'mv-actions' }, predict, find);
    var names = PARTS.concat(GAP).map(function (p) {
      return { part: p, el: button('', function () { store.set(choose(store.get(), p.id)); }, { 'data-mv-part': p.id, 'aria-pressed': 'false' }) };
    });
    names.forEach(function (x) { x.where = h('small'); x.el.replaceChildren(h('b', { text: x.part.n ? String(x.part.n) : '–', 'aria-hidden': 'true' }), h('span', { text: x.part.name }), x.where); });
    var list = h('div', { class: 'mv-list', role: 'group', 'aria-label': 'Part names' }, names.map(function (x) { return x.el; }));
    var check = button('Choose this marker', function () { store.set({ findPick: store.get().rigPart }); }, { class: 'main', 'data-mv-act': 'check' });
    var on = button('Next part', function () { store.set(goTo(store.get().findStep + 1)); act.focus(finished(store.get()) ? 'again' : 'pin'); }, { class: 'main', 'data-mv-act': 'next-part' });
    var stop = button('Back to the names', function () { store.set(goTo(0)); act.focus('find'); }, { 'data-mv-act': 'stop' });
    var again = button('Start again', function () { store.set(goTo(1)); act.focus('pin'); }, { class: 'main', 'data-mv-act': 'again' });
    var el = h('div', { class: 'mv-side' });

    function say(a, b, c) { [[head, a], [text, b], [more, c || '']].forEach(function (x) { if (x[0].textContent !== x[1]) x[0].textContent = x[1]; }); more.hidden = !c; }
    function swap(mode) { // names leave the page while the practice is open, so nothing can give an answer away
      if (mode === shown) return;
      shown = mode;
      el.replaceChildren.apply(el, mode === 'find' ? [about, result, h('div', { class: 'mv-actions' }, check, on, stop)] :
        mode === 'done' ? [about, h('div', { class: 'mv-actions' }, again, stop)] : [about, actions, list]);
    }
    return {
      el: el, find: find, again: again,
      sync: function (s) {
        var p = part(s.rigPart);
        if (finding(s)) {
          var q = question(s), m = marked(s);
          swap('find');
          say('Find ' + asked(q) + ' (' + s.findStep + ' of ' + FIND.length + ')', p ? 'Marker ' + p.n + ' is chosen: ' + p.look + '.' : 'Tap a part or its numbered marker. Use Close-up for a better look.', 'Names are hidden until you choose. This is practice and is not saved.');
          var words = !m ? '' : m.ok ? 'Correct. Marker ' + p.n + ' is ' + lower(p) + '.' : 'Not quite. Marker ' + p.n + ' is ' + lower(p) + '. ' + q.hint;
          if (result.textContent !== words) result.textContent = words;
          result.className = 'feedback mv-result' + (m ? m.ok ? ' right' : ' wrong' : '');
          check.disabled = !p || !!m;
          check.hidden = !!m && m.ok; on.hidden = !(m && m.ok);
          on.textContent = s.findStep === FIND.length ? 'Finish' : 'Next part';
          return;
        }
        if (finished(s)) { swap('done'); say('All ' + FIND.length + ' parts found', 'Next, choose a part from the names and predict what it does in the live 3D model.'); return; }
        swap('names');
        if (p) say((p.n ? p.n + '. ' : '') + p.name, p.what, p.predict ? '' : 'The live 3D model shows this part when it is pulled apart. It is not one of the parts you predict.');
        else say('Get to know the parts', s.rigView === 'complete' ? 'This is the motor as you meet it on the job. Choose a number, a name or the part itself.' : 'The same motor with its parts spaced out. Choose a number, a name or the part itself.', s.rigView === 'complete' ? 'Names marked Inside open the exploded picture.' : '');
        predict.textContent = !p ? 'Back to live 3D' : p.predict ? 'Predict it in live 3D' : 'See it in live 3D';
        names.forEach(function (x) {
          var away = x.part.n && !seen(s.rigView, x.part.id), words = away ? 'Inside' : x.part.n ? '' : 'A space';
          press(x.el, x.part.id === s.rigPart);
          if (x.where.textContent !== words) x.where.textContent = words;
        });
      }
    };
  }
  function asked(q) { return (q.article || 'the') + ' ' + q.ask; }
  function lower(p) { var t = p.name.charAt(0).toLowerCase() + p.name.slice(1); return 'the ' + t; }

  // The 3D Machine tab: the switch, the live lab as it was, and the pictures. Only one of them shows at a time.
  function buildRig(ctx, live) {
    var h = ECD.h, store = ctx.store, top = buildSwitch(store), stages = {}, frame = 0, hands = null;
    function pick(id) { store.set(choose(store.get(), id)); }
    function goLive() {
      var id = store.get().rigPart, p = part(id);
      store.set(p ? toLive(id) : open('live'));
      var main = el.closest('main'), control = p && p.predict && live.el.querySelector('[data-key="piece"]');
      if (main) main.scrollTop = 0;
      (control || top.live).focus({ preventScroll: true });
    }
    var side = buildSide(store, {
      live: goLive,
      // The pressed button may leave the page, so hand the keyboard to the next useful place.
      focus: function (where) { ({ find: side.find, again: side.again }[where] || stages.exploded.el.querySelector('.mv-pin')).focus({ preventScroll: true }); }
    });
    var hold = h('div', { class: 'mv-hold' }), note = h('p', { class: 'caption mv-note' });
    var back = ECD.button('Previous', function () { step(-1); }, { 'data-mv-act': 'back' }), on = ECD.button('Next', function () { step(1); }, { 'data-mv-act': 'next' });
    var close = ECD.button('Close-up', function () { store.set({ rigClose: !store.get().rigClose }); }, { 'data-mv-act': 'close', 'aria-pressed': 'false' });
    function step(way) { var s = store.get(); store.set({ rigPart: next(s, way), findPick: '' }); }
    var views = h('section', { class: 'mv', 'aria-label': 'Motor parts picture', hidden: true },
      h('div', { class: 'mv-main' }, hold, h('div', { class: 'mv-tools', role: 'group', 'aria-label': 'Picture tools' }, back, on, close)), side.el, note);
    var el = h('div', { class: 'mv-wrap' }, top.el, live.el, views);

    function sync(s) {
      var view = VIEWS[s.rigView] ? s.rigView : '', held = s.rigView === 'hands' && known('hands');
      top.sync(s);
      live.el.hidden = !!view || held;
      if (held && !hands) { // built, and its mesh fetched, the first time it is shown
        hands = ECD.motorHands.build({ store: store, parts: PARTS, pictures: VIEWS, live: goLive, reduced: ctx.osReduced });
        views.before(hands.el);
      }
      if (hands) { hands.el.hidden = !held; hands.sync(s, held); }
      views.hidden = !view;
      if (!view) return;
      if (!stages[view]) { stages[view] = buildStage(view, pick); hold.append(stages[view].el); }
      Object.keys(stages).forEach(function (k) { stages[k].el.hidden = k !== view; });
      stages[view].sync(s);
      side.sync(s);
      close.disabled = !seen(view, s.rigPart);
      press(close, s.rigClose && !close.disabled);
      var words = view === 'complete' ? NOTE_WHOLE : NOTE;
      if (note.textContent !== words) note.textContent = words;
    }
    // Only the keys below change this page. The lesson clock changes others many times a second.
    var KEYS = Object.keys(START).concat('stepMode'), last = null;
    var off = store.subscribe(function (s) { if (last && KEYS.every(function (k) { return last[k] === s[k]; })) return; last = s; sync(s); });
    last = store.get();
    sync(last);

    // A way in from the whiteboard, where the lesson opens. The board makes its own top row, so wait for it. Wide screens only, in motor-views.css.
    var door = ECD.button('See the motor parts', function () { store.set(open('exploded')); ctx.goPart('rig'); }, { class: 'mv-door wb-btn', 'data-mv-act': 'door' });
    function hang() {
      frame = 0;
      var row = ECD.studio && ECD.studio.host.querySelector('#wb-tools');
      if (row && !row.contains(door)) row.insertBefore(door, row.querySelector('#wb-displays'));
    }
    function soon() { if (!frame && !door.isConnected && store.get().part === 'whiteboard') frame = root.requestAnimationFrame(hang); }
    var offDoor = store.subscribe(soon);
    soon();

    return Object.assign({}, live, { el: el, enter: enter, hands: function () { return hands; }, dispose: function () {
      off(); offDoor();
      if (hands) hands.dispose();
      if (frame) root.cancelAnimationFrame(frame);
      door.remove();
      Object.keys(stages).forEach(function (k) { stages[k].dispose(); });
      live.dispose();
    } });
  }

  // The 2D & Graphs tab keeps its lab and gets a card under it that opens the pictures.
  function buildTeach(ctx, live) {
    var h = ECD.h;
    function way(view, main) { return ECD.button(view === 'hands' ? 'Hands-on motor' : VIEWS[view].name, function () { ctx.store.set(open(view)); ctx.goPart('rig'); }, { class: main ? 'main' : null, 'data-mv-open': view }); }
    return Object.assign({}, live, { el: h('div', { class: 'mv-wrap' }, live.el, h('section', { class: 'mv-card', 'aria-label': 'Motor parts pictures' },
      h('img', { src: VIEWS.complete.src, alt: '', loading: 'lazy', decoding: 'async', width: 1920, height: 1080 }),
      h('div', {}, h('h2', { text: 'See what the parts look like' }), h('p', { text: known('hands') ? 'Turn the motor, pull its parts out and put it back together, or study it in two still teaching pictures. Then predict what the parts do in the live 3D model.' : 'Two still teaching pictures of the motor, complete and with its parts spaced out. Name the parts, then predict what they do in the live 3D model.' }),
        h('div', { class: 'mv-actions' }, known('hands') && way('hands', true), way('exploded', !known('hands')), way('complete'))))) });
  }

  ECD.buildMotorViews = function (ctx, config) {
    var live = ECD.buildLab(ctx, config);
    // The second view shows only the live model, exactly as before.
    if (ECD.displays && ECD.displays.receiver) return live;
    return config.kind === 'rig' ? buildRig(ctx, live) : buildTeach(ctx, live);
  };

  ECD.motorViews = {
    parts: PARTS, gap: GAP, views: VIEWS, find: FIND, start: START, pin: PIN,
    layout: layout, closeUp: closeUp, hit: hit, open: open, enter: enter, choose: choose, next: next, goTo: goTo, toLive: toLive, marked: marked, finding: finding,
    // Joins the pictures to a lesson that ECD.lab has already declared.
    attach: function (id) {
      var lesson = ECD.lessons[id];
      lesson.buildView = 'buildMotorViews';
      // rig… names go back to their first value when the whiteboard opens the 3D machine, so Bring to 3D always shows the live model.
      Object.assign(lesson.state, START);
      // Reset view on the live model or in 2D returns to the live model, and the next visit to the tab opens hands-on again. The practice
      // stays where it was, like the other answers. Reset all clears it. The hands-on motor has its own Reset view.
      lesson.resets.push('rigView', 'rigPicked', 'rigPart', 'rigClose');
      // A review pin puts every key listed here back to its first value, so a pin on the live model never opens behind a picture.
      lesson.labSpec.state.rigView = START.rigView;
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
