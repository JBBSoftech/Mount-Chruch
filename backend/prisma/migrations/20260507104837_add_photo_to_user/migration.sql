/*
  Warnings:

  - The primary key for the `AttendanceRecord` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `serviceId` on the `AttendanceRecord` table. All the data in the column will be lost.
  - You are about to drop the column `serviceType` on the `AttendanceRecord` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `AttendanceRecord` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `memberId` on the `AttendanceRecord` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(36)`.
  - You are about to alter the column `churchId` on the `AttendanceRecord` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `BabyDedication` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `memberId` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `babyName` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `fatherName` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `motherName` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `givenBy` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `churchPlace` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `churchId` on the `BabyDedication` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `BaptismService` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `memberId` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `name` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `fatherName` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `givenBy` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchPlace` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `witness` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `BaptismService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `BibleStudy` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `messageHeading` on the `BibleStudy` table. All the data in the column will be lost.
  - You are about to drop the column `nonMemberCount` on the `BibleStudy` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `BibleStudy` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `BibleStudy` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `worship` on the `BibleStudy` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `BibleStudy` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `message` on the `BibleStudy` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(150)`.
  - You are about to alter the column `churchId` on the `BibleStudy` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `BlessingPrayer` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `messageHeading` on the `BlessingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `nonMemberCount` on the `BlessingPrayer` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `BlessingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `BlessingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `BlessingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `BlessingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `message` on the `BlessingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `BlessingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to drop the column `nonMemberCount` on the `BreakingPrayer` table. All the data in the column will be lost.
  - You are about to alter the column `song` on the `BreakingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `BreakingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `BreakingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `BreakingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to drop the column `messageHeading` on the `CareCell` table. All the data in the column will be lost.
  - You are about to alter the column `area` on the `CareCell` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `believerName` on the `CareCell` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `song` on the `CareCell` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `CareCell` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `CareCell` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `message` on the `CareCell` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `CareCell` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `ChurchConfig` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `ChurchConfig` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(36)`.
  - You are about to alter the column `churchId` on the `ChurchConfig` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `CryForRevival` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `nonMemberCount` on the `CryForRevival` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `CryForRevival` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `CryForRevival` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `CryForRevival` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `CryForRevival` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `bibleMeditation` on the `CryForRevival` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - The primary key for the `DiscipleshipPrayer` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `nonMemberCount` on the `DiscipleshipPrayer` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `DiscipleshipPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `DiscipleshipPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `DiscipleshipPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `DiscipleshipPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `bibleMeditation` on the `DiscipleshipPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `DiscipleshipPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `EventPreparation` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `EventPreparation` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `event` on the `EventPreparation` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `assignee` on the `EventPreparation` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `action` on the `EventPreparation` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `EventPreparation` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `Family` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `Family` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(36)`.
  - You are about to alter the column `familyIdNo` on the `Family` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `headName` on the `Family` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `churchId` on the `Family` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `FastingPrayer40Days` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `FastingPrayer40Days` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `FastingPrayer40Days` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `FastingPrayer40Days` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `FastingPrayer40Days` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `message` on the `FastingPrayer40Days` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `messageHeading` on the `FastingPrayer40Days` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `FastingPrayer40Days` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `FuneralService` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `memberId` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `name` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(30)`.
  - You are about to alter the column `address` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(200)`.
  - You are about to alter the column `song` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `message` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchPlace` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `FuneralService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `GospelMinistry` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `nonMemberCount` on the `GospelMinistry` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `GospelMinistry` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `whichArea` on the `GospelMinistry` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `trackGiven` on the `GospelMinistry` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `GospelMinistry` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `HealingPrayer` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `messageHeading` on the `HealingPrayer` table. All the data in the column will be lost.
  - You are about to drop the column `nonMemberCount` on the `HealingPrayer` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `HealingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `HealingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `HealingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `HealingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `message` on the `HealingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(150)`.
  - You are about to alter the column `churchId` on the `HealingPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `HospitalVisiting` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `HospitalVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `patientName` on the `HospitalVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `hospitalName` on the `HospitalVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `whoWent` on the `HospitalVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `problem` on the `HospitalVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(150)`.
  - You are about to alter the column `churchId` on the `HospitalVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `HouseVisiting` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `HouseVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `name` on the `HouseVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `area` on the `HouseVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `whoWent` on the `HouseVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `HouseVisiting` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `KidsService` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `KidsService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `prayer` on the `KidsService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `song` on the `KidsService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `memoryVerse` on the `KidsService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `story` on the `KidsService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `snacks` on the `KidsService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `KidsService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `MainMinister` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `MainMinister` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `memberId` on the `MainMinister` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `ministerName` on the `MainMinister` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `designation` on the `MainMinister` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `phone` on the `MainMinister` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `email` on the `MainMinister` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `churchId` on the `MainMinister` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `MainMinisterAttendance` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `MainMinisterAttendance` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `ministerId` on the `MainMinisterAttendance` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `MarriageService` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `groomMemberId` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `groomName` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `groomFatherName` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `groomAddress` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(200)`.
  - You are about to alter the column `groomEducation` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `groomPhone` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `groomWork` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `groomWitnessName` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `groomWitnessAddress` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(200)`.
  - You are about to alter the column `brideMemberId` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `brideName` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `brideFatherName` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `brideAddress` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(200)`.
  - You are about to alter the column `brideEducation` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `bridePhone` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `brideWork` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `brideWitnessName` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `brideWitnessAddress` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(200)`.
  - You are about to alter the column `whoConducuted` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `marriagePlace` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(200)`.
  - You are about to alter the column `groomAadhar` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(12)`.
  - You are about to alter the column `brideAadhar` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(12)`.
  - You are about to alter the column `groomRationCard` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `brideRationCard` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `groomWitnessAadhar` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(12)`.
  - You are about to alter the column `brideWitnessAadhar` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(12)`.
  - You are about to alter the column `churchId` on the `MarriageService` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `Member` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `buildingName` on the `Member` table. All the data in the column will be lost.
  - You are about to drop the column `doorNo` on the `Member` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(36)`.
  - You are about to alter the column `familyId` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(36)`.
  - You are about to alter the column `firstName` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `lastName` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `relationship` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(30)`.
  - You are about to alter the column `contactNo` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(15)`.
  - You are about to alter the column `whatsappNo` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(15)`.
  - You are about to alter the column `street` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `area` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `areaCode` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(10)`.
  - You are about to alter the column `taluk` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `pincode` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(10)`.
  - You are about to alter the column `educationDetail` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `stdDegree` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `passYear` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(10)`.
  - You are about to alter the column `businessProfession` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `jobTitle` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `companyName` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `officeAddress` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(200)`.
  - You are about to alter the column `churchId` on the `Member` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `MinistersPrayer` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `MinistersPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `MinistersPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `MinistersPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `MinistersPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `bibleMeditation` on the `MinistersPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `MinistersPrayer` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - The primary key for the `MinistersPrayerAttendance` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `MinistersPrayerAttendance` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `ministersPrayerId` on the `MinistersPrayerAttendance` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `memberId` on the `MinistersPrayerAttendance` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `ministerName` on the `MinistersPrayerAttendance` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - The primary key for the `Missionary` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `state` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `field` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `name` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `fatherName` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `bloodGroup` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `address` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - You are about to alter the column `city` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `pincode` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `phone` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `whatsapp` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `email` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `panNo` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - You are about to alter the column `aadharNo` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `churchId` on the `Missionary` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(50)`.
  - The primary key for the `MorningDevotion` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `nonMemberCount` on the `MorningDevotion` table. All the data in the column will be lost.
  - You are about to alter the column `id` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - You are about to alter the column `song` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `worship` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `prayer` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `bibleReading` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `biblePortion` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `meditation` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(100)`.
  - You are about to alter the column `churchId` on the `MorningDevotion` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(20)`.
  - Added the required column `churchId` to the `MainMinisterAttendance` table without a default value. This is not possible if the table is not empty.
  - Added the required column `memberId` to the `Member` table without a default value. This is not possible if the table is not empty.
  - Added the required column `month` to the `Missionary` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "AttendanceRecord" DROP CONSTRAINT "AttendanceRecord_churchId_fkey";

-- DropForeignKey
ALTER TABLE "AttendanceRecord" DROP CONSTRAINT "AttendanceRecord_memberId_fkey";

-- DropForeignKey
ALTER TABLE "BabyDedication" DROP CONSTRAINT "BabyDedication_churchId_fkey";

-- DropForeignKey
ALTER TABLE "BabyDedication" DROP CONSTRAINT "BabyDedication_memberId_fkey";

-- DropForeignKey
ALTER TABLE "BaptismService" DROP CONSTRAINT "BaptismService_churchId_fkey";

-- DropForeignKey
ALTER TABLE "BaptismService" DROP CONSTRAINT "BaptismService_memberId_fkey";

-- DropForeignKey
ALTER TABLE "BibleStudy" DROP CONSTRAINT "BibleStudy_churchId_fkey";

-- DropForeignKey
ALTER TABLE "BlessingPrayer" DROP CONSTRAINT "BlessingPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "BreakingPrayer" DROP CONSTRAINT "BreakingPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "CareCell" DROP CONSTRAINT "CareCell_churchId_fkey";

-- DropForeignKey
ALTER TABLE "ChurchConfig" DROP CONSTRAINT "ChurchConfig_churchId_fkey";

-- DropForeignKey
ALTER TABLE "ClassGrade" DROP CONSTRAINT "ClassGrade_churchId_fkey";

-- DropForeignKey
ALTER TABLE "DiscipleshipPrayer" DROP CONSTRAINT "DiscipleshipPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "EventPreparation" DROP CONSTRAINT "EventPreparation_churchId_fkey";

-- DropForeignKey
ALTER TABLE "Family" DROP CONSTRAINT "Family_churchId_fkey";

-- DropForeignKey
ALTER TABLE "FastingPrayer40Days" DROP CONSTRAINT "FastingPrayer40Days_churchId_fkey";

-- DropForeignKey
ALTER TABLE "FuneralService" DROP CONSTRAINT "FuneralService_churchId_fkey";

-- DropForeignKey
ALTER TABLE "FuneralService" DROP CONSTRAINT "FuneralService_memberId_fkey";

-- DropForeignKey
ALTER TABLE "GospelMinistry" DROP CONSTRAINT "GospelMinistry_churchId_fkey";

-- DropForeignKey
ALTER TABLE "HealingPrayer" DROP CONSTRAINT "HealingPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "HospitalVisiting" DROP CONSTRAINT "HospitalVisiting_churchId_fkey";

-- DropForeignKey
ALTER TABLE "HouseVisiting" DROP CONSTRAINT "HouseVisiting_churchId_fkey";

-- DropForeignKey
ALTER TABLE "KidsService" DROP CONSTRAINT "KidsService_churchId_fkey";

-- DropForeignKey
ALTER TABLE "MainMinister" DROP CONSTRAINT "MainMinister_churchId_fkey";

-- DropForeignKey
ALTER TABLE "MainMinister" DROP CONSTRAINT "MainMinister_memberId_fkey";

-- DropForeignKey
ALTER TABLE "MainMinisterAttendance" DROP CONSTRAINT "MainMinisterAttendance_ministerId_fkey";

-- DropForeignKey
ALTER TABLE "MarriageService" DROP CONSTRAINT "MarriageService_brideMemberId_fkey";

-- DropForeignKey
ALTER TABLE "MarriageService" DROP CONSTRAINT "MarriageService_churchId_fkey";

-- DropForeignKey
ALTER TABLE "MarriageService" DROP CONSTRAINT "MarriageService_groomMemberId_fkey";

-- DropForeignKey
ALTER TABLE "Member" DROP CONSTRAINT "Member_churchId_fkey";

-- DropForeignKey
ALTER TABLE "Member" DROP CONSTRAINT "Member_familyId_fkey";

-- DropForeignKey
ALTER TABLE "MinistersPrayer" DROP CONSTRAINT "MinistersPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "MinistersPrayerAttendance" DROP CONSTRAINT "MinistersPrayerAttendance_memberId_fkey";

-- DropForeignKey
ALTER TABLE "MinistersPrayerAttendance" DROP CONSTRAINT "MinistersPrayerAttendance_ministersPrayerId_fkey";

-- DropForeignKey
ALTER TABLE "Missionary" DROP CONSTRAINT "Missionary_churchId_fkey";

-- DropForeignKey
ALTER TABLE "MissionaryChild" DROP CONSTRAINT "MissionaryChild_missionaryId_fkey";

-- DropForeignKey
ALTER TABLE "MissionaryMonthlyReport" DROP CONSTRAINT "MissionaryMonthlyReport_missionaryId_fkey";

-- DropForeignKey
ALTER TABLE "MissionaryMonthlyReport" DROP CONSTRAINT "MissionaryMonthlyReport_sponsorMemberId_fkey";

-- DropForeignKey
ALTER TABLE "MissionarySpouse" DROP CONSTRAINT "MissionarySpouse_missionaryId_fkey";

-- DropForeignKey
ALTER TABLE "MorningDevotion" DROP CONSTRAINT "MorningDevotion_churchId_fkey";

-- DropForeignKey
ALTER TABLE "PrayerRoomMinister" DROP CONSTRAINT "PrayerRoomMinister_churchId_fkey";

-- DropForeignKey
ALTER TABLE "PrayerRoomMinister" DROP CONSTRAINT "PrayerRoomMinister_memberId_fkey";

-- DropForeignKey
ALTER TABLE "PreparationPrayer" DROP CONSTRAINT "PreparationPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "PromiseService" DROP CONSTRAINT "PromiseService_churchId_fkey";

-- DropForeignKey
ALTER TABLE "RevivalPrayerMeeting" DROP CONSTRAINT "RevivalPrayerMeeting_churchId_fkey";

-- DropForeignKey
ALTER TABLE "RoundsPrayer" DROP CONSTRAINT "RoundsPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "SpecialMeeting" DROP CONSTRAINT "SpecialMeeting_churchId_fkey";

-- DropForeignKey
ALTER TABLE "SundayMountService" DROP CONSTRAINT "SundayMountService_churchId_fkey";

-- DropForeignKey
ALTER TABLE "VillagePrayerCell" DROP CONSTRAINT "VillagePrayerCell_churchId_fkey";

-- DropForeignKey
ALTER TABLE "VillageService" DROP CONSTRAINT "VillageService_churchId_fkey";

-- DropForeignKey
ALTER TABLE "VillageSundaySchool" DROP CONSTRAINT "VillageSundaySchool_churchId_fkey";

-- DropForeignKey
ALTER TABLE "VisionFastingPrayer" DROP CONSTRAINT "VisionFastingPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "Visitor" DROP CONSTRAINT "Visitor_churchId_fkey";

-- DropForeignKey
ALTER TABLE "WatchmanPrayer" DROP CONSTRAINT "WatchmanPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "WomensPrayer" DROP CONSTRAINT "WomensPrayer_churchId_fkey";

-- DropForeignKey
ALTER TABLE "YouthBoysMeeting" DROP CONSTRAINT "YouthBoysMeeting_churchId_fkey";

-- DropForeignKey
ALTER TABLE "YouthGirlsMeeting" DROP CONSTRAINT "YouthGirlsMeeting_churchId_fkey";

-- DropIndex
DROP INDEX "MainMinisterAttendance_ministerId_date_key";

-- AlterTable
ALTER TABLE "AttendanceRecord" DROP CONSTRAINT "AttendanceRecord_pkey",
DROP COLUMN "serviceId",
DROP COLUMN "serviceType",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "memberId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "BabyDedication" DROP CONSTRAINT "BabyDedication_pkey",
ADD COLUMN     "phone" VARCHAR(20),
ADD COLUMN     "phoneNumber" VARCHAR(20),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "memberId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "babyName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "fatherName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "motherName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "givenBy" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "churchPlace" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "BabyDedication_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "BaptismService" DROP CONSTRAINT "BaptismService_pkey",
ADD COLUMN     "phone" VARCHAR(20),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "memberId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "name" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "fatherName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "givenBy" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchPlace" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "witness" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "BaptismService_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "BibleStudy" DROP CONSTRAINT "BibleStudy_pkey",
DROP COLUMN "messageHeading",
DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "message" SET DATA TYPE VARCHAR(150),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "BibleStudy_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "BlessingPrayer" DROP CONSTRAINT "BlessingPrayer_pkey",
DROP COLUMN "messageHeading",
DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "message" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "BlessingPrayer_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "BreakingPrayer" DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20);

-- AlterTable
ALTER TABLE "CareCell" DROP COLUMN "messageHeading",
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "area" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "believerName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "message" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20);

-- AlterTable
ALTER TABLE "ChurchConfig" DROP CONSTRAINT "ChurchConfig_pkey",
ADD COLUMN     "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "ChurchConfig_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "CryForRevival" DROP CONSTRAINT "CryForRevival_pkey",
DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "bibleMeditation" SET DATA TYPE VARCHAR(100),
ADD CONSTRAINT "CryForRevival_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "DiscipleshipPrayer" DROP CONSTRAINT "DiscipleshipPrayer_pkey",
DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "bibleMeditation" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "DiscipleshipPrayer_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "EventPreparation" DROP CONSTRAINT "EventPreparation_pkey",
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "event" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "assignee" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "action" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "EventPreparation_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Family" DROP CONSTRAINT "Family_pkey",
ADD COLUMN     "offeringsTotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "familyIdNo" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "headName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "Family_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "FastingPrayer" ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36);

-- AlterTable
ALTER TABLE "FastingPrayer40Days" DROP CONSTRAINT "FastingPrayer40Days_pkey",
ADD COLUMN     "PrayerLeadby" VARCHAR(30),
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "message" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "messageHeading" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "FastingPrayer40Days_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "FuneralService" DROP CONSTRAINT "FuneralService_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "memberId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "name" SET DATA TYPE VARCHAR(30),
ALTER COLUMN "address" SET DATA TYPE VARCHAR(200),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "message" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchPlace" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "FuneralService_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "GospelMinistry" DROP CONSTRAINT "GospelMinistry_pkey",
DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "whichArea" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "trackGiven" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "GospelMinistry_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "HealingPrayer" DROP CONSTRAINT "HealingPrayer_pkey",
DROP COLUMN "messageHeading",
DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "message" SET DATA TYPE VARCHAR(150),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "HealingPrayer_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "HospitalVisiting" DROP CONSTRAINT "HospitalVisiting_pkey",
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "patientName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "hospitalName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "whoWent" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "problem" SET DATA TYPE VARCHAR(150),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "HospitalVisiting_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "HouseVisiting" DROP CONSTRAINT "HouseVisiting_pkey",
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "name" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "area" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "whoWent" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "HouseVisiting_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "KidsService" DROP CONSTRAINT "KidsService_pkey",
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "memoryVerse" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "story" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "total" SET DEFAULT 0,
ALTER COLUMN "snacks" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "KidsService_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "MainMinister" DROP CONSTRAINT "MainMinister_pkey",
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "memberId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "ministerName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "designation" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "phone" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "MainMinister_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "MainMinisterAttendance" DROP CONSTRAINT "MainMinisterAttendance_pkey",
ADD COLUMN     "churchId" VARCHAR(20) NOT NULL,
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "ministerId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "MainMinisterAttendance_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "MarriageService" DROP CONSTRAINT "MarriageService_pkey",
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "groomMemberId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "groomName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "groomFatherName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "groomAddress" SET DATA TYPE VARCHAR(200),
ALTER COLUMN "groomEducation" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "groomPhone" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "groomWork" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "groomWitnessName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "groomWitnessAddress" SET DATA TYPE VARCHAR(200),
ALTER COLUMN "brideMemberId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "brideName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "brideFatherName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "brideAddress" SET DATA TYPE VARCHAR(200),
ALTER COLUMN "brideEducation" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "bridePhone" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "brideWork" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "brideWitnessName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "brideWitnessAddress" SET DATA TYPE VARCHAR(200),
ALTER COLUMN "whoConducuted" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "marriagePlace" SET DATA TYPE VARCHAR(200),
ALTER COLUMN "groomAadhar" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "brideAadhar" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "groomRationCard" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "brideRationCard" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "groomWitnessAadhar" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "brideWitnessAadhar" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "MarriageService_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Member" DROP CONSTRAINT "Member_pkey",
DROP COLUMN "buildingName",
DROP COLUMN "doorNo",
ADD COLUMN     "age" INTEGER,
ADD COLUMN     "baptizedYears" INTEGER,
ADD COLUMN     "courseDuration" INTEGER,
ADD COLUMN     "currentLevel" VARCHAR(50),
ADD COLUMN     "doorNoBuilding" VARCHAR(100),
ADD COLUMN     "educationData" JSONB DEFAULT '{}',
ADD COLUMN     "educationStatus" VARCHAR(20),
ADD COLUMN     "educationType" VARCHAR(20),
ADD COLUMN     "familyPhoto" TEXT,
ADD COLUMN     "isDeceased" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "joiningDate" TIMESTAMP(6),
ADD COLUMN     "lastUpdated" TIMESTAMP(6),
ADD COLUMN     "marriedYears" INTEGER,
ADD COLUMN     "memberId" VARCHAR(20) NOT NULL,
ADD COLUMN     "milestones" JSONB DEFAULT '[]',
ADD COLUMN     "nextStep" VARCHAR(50),
ADD COLUMN     "notifications" JSONB DEFAULT '[]',
ADD COLUMN     "offeringsTotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "familyId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "firstName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "lastName" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "relationship" SET DATA TYPE VARCHAR(30),
ALTER COLUMN "contactNo" SET DATA TYPE VARCHAR(15),
ALTER COLUMN "whatsappNo" SET DATA TYPE VARCHAR(15),
ALTER COLUMN "street" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "area" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "areaCode" SET DATA TYPE VARCHAR(10),
ALTER COLUMN "taluk" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "pincode" SET DATA TYPE VARCHAR(10),
ALTER COLUMN "educationDetail" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "stdDegree" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "passYear" SET DATA TYPE VARCHAR(10),
ALTER COLUMN "businessProfession" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "jobTitle" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "companyName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "officeAddress" SET DATA TYPE VARCHAR(200),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "Member_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "MinistersPrayer" DROP CONSTRAINT "MinistersPrayer_pkey",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "bibleMeditation" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "MinistersPrayer_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "MinistersPrayerAttendance" DROP CONSTRAINT "MinistersPrayerAttendance_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "ministersPrayerId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "memberId" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "ministerName" SET DATA TYPE VARCHAR(100),
ADD CONSTRAINT "MinistersPrayerAttendance_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Missionary" DROP CONSTRAINT "Missionary_pkey",
ADD COLUMN     "AcName" VARCHAR(100),
ADD COLUMN     "Amount" INTEGER,
ADD COLUMN     "childDob" TIMESTAMP(3),
ADD COLUMN     "childName" VARCHAR(100),
ADD COLUMN     "children" JSONB,
ADD COLUMN     "givenAmount" DECIMAL(12,2),
ADD COLUMN     "ifscCode" VARCHAR(50),
ADD COLUMN     "member" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "missionaryAcNo" VARCHAR(50),
ADD COLUMN     "month" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "notes" TEXT,
ADD COLUMN     "receivedDate" TIMESTAMP(3),
ADD COLUMN     "reportCreatedAt" TIMESTAMP(3),
ADD COLUMN     "reportFamilyPhoto" TEXT,
ADD COLUMN     "reportFile" TEXT,
ADD COLUMN     "reportMonth" TIMESTAMP(3),
ADD COLUMN     "reportReceived" BOOLEAN DEFAULT false,
ADD COLUMN     "reportUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "sponsorIsMember" BOOLEAN DEFAULT true,
ADD COLUMN     "sponsorMemberId" TEXT,
ADD COLUMN     "sponsorName" TEXT,
ADD COLUMN     "spouseDob" TIMESTAMP(3),
ADD COLUMN     "spouseName" VARCHAR(100),
ADD COLUMN     "upload" TEXT,
ALTER COLUMN "id" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "state" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "field" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "name" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "fatherName" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "bloodGroup" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "address" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "city" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "pincode" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "phone" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "whatsapp" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "panNo" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "aadharNo" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(50),
ADD CONSTRAINT "Missionary_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "MorningDevotion" DROP CONSTRAINT "MorningDevotion_pkey",
DROP COLUMN "nonMemberCount",
ADD COLUMN     "isMember" BOOLEAN DEFAULT true,
ADD COLUMN     "leadBy" VARCHAR(100),
ADD COLUMN     "updatedById" VARCHAR(36),
ALTER COLUMN "id" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "song" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "worship" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "prayer" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "bibleReading" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "biblePortion" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "meditation" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "churchId" SET DATA TYPE VARCHAR(20),
ADD CONSTRAINT "MorningDevotion_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "PrayerRoomMinister" ADD COLUMN     "updatedById" VARCHAR(36);

-- AlterTable
ALTER TABLE "PreparationPrayer" ADD COLUMN     "updatedById" VARCHAR(36);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isActive" BOOLEAN DEFAULT true,
ADD COLUMN     "photo" TEXT;

-- AlterTable
ALTER TABLE "WomensPrayer" ADD COLUMN     "updatedById" VARCHAR(36);

-- CreateTable
CREATE TABLE "Offering" (
    "id" VARCHAR(20) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "month" VARCHAR(7),
    "isMember" BOOLEAN NOT NULL DEFAULT true,
    "memberId" VARCHAR(36),
    "memberName" VARCHAR(100),
    "offeringType" VARCHAR(100),
    "amount" DECIMAL(12,2),
    "totalAmount" DECIMAL(12,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "churchId" VARCHAR(20) NOT NULL,
    "updatedById" VARCHAR(36),

    CONSTRAINT "Offering_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Member" ADD CONSTRAINT "Member_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
