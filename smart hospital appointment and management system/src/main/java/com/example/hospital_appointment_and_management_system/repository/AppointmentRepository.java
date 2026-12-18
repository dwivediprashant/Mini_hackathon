package com.example.hospital_appointment_and_management_system.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.hospital_appointment_and_management_system.model.Appointment;
import com.example.hospital_appointment_and_management_system.model.AppointmentStatus;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    @Query("""
            select count(a) > 0 from Appointment a
            where a.doctor.id = :doctorId
              and a.appointmentDateTime = :appointmentDateTime
              and a.status <> :cancelled
            """)
    boolean hasActiveSlot(@Param("doctorId") Long doctorId,
            @Param("appointmentDateTime") LocalDateTime appointmentDateTime,
            @Param("cancelled") AppointmentStatus cancelled);

    @Query("""
            select count(a) from Appointment a
            where a.doctor.id = :doctorId
              and a.appointmentDateTime between :start and :end
            """)
    long countTokensForDay(@Param("doctorId") Long doctorId,
            @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            select a from Appointment a
            where a.appointmentDateTime between :start and :end
              and (:doctorId is null or a.doctor.id = :doctorId)
              and a.status <> :cancelled
            """)
    List<Appointment> findQueue(@Param("doctorId") Long doctorId,
            @Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
            @Param("cancelled") AppointmentStatus cancelled);
}
