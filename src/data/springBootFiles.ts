export interface SpringBootFile {
  filename: string;
  packagePath: string;
  summary: string;
  code: string;
}

export const SPRING_BOOT_FILES: SpringBootFile[] = [
  {
    filename: 'Employee.java',
    packagePath: 'src/main/java/com/example/employees/Employee.java',
    summary: 'Data model matching the JSON schema returned and accepted by the API.',
    code: `package com.example.employees;

public class Employee {

    private String employee_id;
    private String first_name;
    private String last_name;
    private String email;
    private String title;
    private String department;

    public Employee() {}

    public Employee(
        String employee_id,
        String first_name,
        String last_name,
        String email,
        String title,
        String department
    ) {
        this.employee_id = employee_id;
        this.first_name = first_name;
        this.last_name = last_name;
        this.email = email;
        this.title = title;
        this.department = department;
    }

    public String getEmployee_id() {
        return employee_id;
    }

    public void setEmployee_id(String employee_id) {
        this.employee_id = employee_id;
    }

    public String getFirst_name() {
        return first_name;
    }

    public void setFirst_name(String first_name) {
        this.first_name = first_name;
    }

    public String getLast_name() {
        return last_name;
    }

    public void setLast_name(String last_name) {
        this.last_name = last_name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }
}`,
  },
  {
    filename: 'Employees.java',
    packagePath: 'src/main/java/com/example/employees/Employees.java',
    summary: 'Wrapper container so GET /employees returns { "Employees": [...] }.',
    code: `package com.example.employees;

import java.util.ArrayList;
import java.util.List;

public class Employees {

    private List<Employee> Employees;

    public List<Employee> getEmployees() {
        if (Employees == null) {
            Employees = new ArrayList<>();
        }
        return Employees;
    }

    public void setEmployees(List<Employee> employees) {
        this.Employees = employees;
    }
}`,
  },
  {
    filename: 'EmployeeManager.java',
    packagePath: 'src/main/java/com/example/employees/EmployeeManager.java',
    summary: 'In-memory repository service with initial records and CRUD helper methods.',
    code: `package com.example.employees;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.stereotype.Repository;

@Repository
public class EmployeeManager {

    private final List<Employee> records = new CopyOnWriteArrayList<>();

    public EmployeeManager() {
        records.add(new Employee(
            "EMP-1001",
            "Jordan",
            "Taylor",
            "jordan.taylor@example.com",
            "Software Engineer",
            "Engineering"
        ));
        records.add(new Employee(
            "EMP-1002",
            "Amina",
            "Bello",
            "amina.bello@example.com",
            "Senior Backend Engineer",
            "Engineering"
        ));
        records.add(new Employee(
            "EMP-1003",
            "David",
            "Okafor",
            "david.okafor@example.com",
            "API Quality Engineer",
            "Quality Engineering"
        ));
    }

    public Employees getAllEmployees() {
        Employees wrapper = new Employees();
        wrapper.setEmployees(List.copyOf(records));
        return wrapper;
    }

    public Optional<Employee> findById(String id) {
        return records.stream()
            .filter(emp -> emp.getEmployee_id().equalsIgnoreCase(id))
            .findFirst();
    }

    public void addEmployee(Employee employee) {
        records.add(employee);
    }

    public boolean deleteById(String id) {
        return records.removeIf(emp -> emp.getEmployee_id().equalsIgnoreCase(id));
    }
}`,
  },
  {
    filename: 'EmployeeController.java',
    packagePath: 'src/main/java/com/example/employees/EmployeeController.java',
    summary: 'REST controller implementing GET, POST, PUT, and DELETE flows with HTTP status codes.',
    code: `package com.example.employees;

import java.net.URI;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/employees")
public class EmployeeController {

    private final EmployeeManager employeeManager;

    public EmployeeController(EmployeeManager employeeManager) {
        this.employeeManager = employeeManager;
    }

    @GetMapping(produces = "application/json")
    public Employees getEmployees() {
        return employeeManager.getAllEmployees();
    }

    @GetMapping(path = "/{id}", produces = "application/json")
    public ResponseEntity<?> getEmployeeById(@PathVariable String id) {
        Optional<Employee> match = employeeManager.findById(id);
        if (match.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "Not Found", "message", "No employee found with ID: " + id));
        }
        return ResponseEntity.ok(match.get());
    }

    @PostMapping(consumes = "application/json", produces = "application/json")
    public ResponseEntity<?> addEmployee(@RequestBody Employee employee) {
        if (employee.getEmployee_id() == null || employee.getEmployee_id().isBlank()) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "Bad Request", "message", "employee_id is required."));
        }
        if (employeeManager.findById(employee.getEmployee_id()).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", "Conflict", "message", "Employee ID already exists."));
        }

        employeeManager.addEmployee(employee);

        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}")
            .buildAndExpand(employee.getEmployee_id())
            .toUri();

        return ResponseEntity.created(location).body(employee);
    }

    @PutMapping(path = "/{id}", consumes = "application/json", produces = "application/json")
    public ResponseEntity<?> updateEmployee(
        @PathVariable String id,
        @RequestBody Employee payload
    ) {
        Optional<Employee> existingOpt = employeeManager.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "Not Found", "message", "No employee found with ID: " + id));
        }

        if (payload.getFirst_name() == null || payload.getFirst_name().isBlank()
            || payload.getLast_name() == null || payload.getLast_name().isBlank()
            || payload.getEmail() == null || payload.getEmail().isBlank()
            || payload.getTitle() == null || payload.getTitle().isBlank()) {
            return ResponseEntity.badRequest()
                .body(Map.of("error", "Bad Request", "message", "first_name, last_name, email, and title are required."));
        }

        Employee existing = existingOpt.get();
        existing.setFirst_name(payload.getFirst_name().trim());
        existing.setLast_name(payload.getLast_name().trim());
        existing.setEmail(payload.getEmail().trim().toLowerCase());
        existing.setTitle(payload.getTitle().trim());
        existing.setDepartment(
            payload.getDepartment() == null || payload.getDepartment().isBlank()
                ? "General"
                : payload.getDepartment().trim()
        );

        return ResponseEntity.ok(existing);
    }

    @DeleteMapping(path = "/{id}", produces = "application/json")
    public ResponseEntity<?> deleteEmployee(@PathVariable String id) {
        boolean removed = employeeManager.deleteById(id);
        if (!removed) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "Not Found", "message", "No employee found with ID: " + id));
        }
        return ResponseEntity.ok(Map.of("deleted", true, "employee_id", id));
    }
}`,
  },
  {
    filename: 'EmployeeControllerTest.java',
    packagePath: 'src/test/java/com/example/employees/EmployeeControllerTest.java',
    summary: 'JUnit 5 + Mockito unit tests verifying GET and POST request behaviour.',
    code: `package com.example.employees;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@ExtendWith(MockitoExtension.class)
class EmployeeControllerTest {

    @Mock
    private EmployeeManager employeeManager;

    private EmployeeController controller;

    @BeforeEach
    void setUp() {
        controller = new EmployeeController(employeeManager);
    }

    @Test
    void returnsEmployeeList() {
        Employees sample = new Employees();
        sample.getEmployees().add(new Employee(
            "EMP-1001", "Jordan", "Taylor",
            "jordan.taylor@example.com",
            "Software Engineer", "Engineering"
        ));

        when(employeeManager.getAllEmployees()).thenReturn(sample);

        Employees result = controller.getEmployees();
        assertEquals(1, result.getEmployees().size());
        assertEquals("EMP-1001", result.getEmployees().get(0).getEmployee_id());
    }

    @Test
    void createsEmployeeAndReturnsCreatedStatus() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/employees");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

        Employee incoming = new Employee(
            "EMP-1006", "Zainab", "Yusuf",
            "zainab.yusuf@example.com",
            "Backend Developer", "Platform Engineering"
        );

        when(employeeManager.findById("EMP-1006")).thenReturn(java.util.Optional.empty());

        ResponseEntity<?> response = controller.addEmployee(incoming);
        assertEquals(201, response.getStatusCode().value());
        assertNotNull(response.getHeaders().getLocation());
        verify(employeeManager, times(1)).addEmployee(incoming);
    }
}`,
  },
];
