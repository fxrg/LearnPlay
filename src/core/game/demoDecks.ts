import type { CourseBundle, Slide } from '@/types/curriculum';
import { buildModuleCurriculum } from '@/core/generation/curriculumBuilder';
import { createSeededRng } from '@/core/generation/rng';

const OS_MODULE_1_SLIDES: Slide[] = [
  {
    index: 1,
    title: 'Processes and Threads',
    bullets: [
      { text: 'Process: an executing program with its own isolated memory space and system resources', level: 0 },
      { text: 'Thread: the smallest unit of CPU execution that shares memory within a parent process', level: 0 },
      { text: 'Context Switch: saving the CPU state of one process and restoring another to resume execution', level: 0 },
      { text: 'Process Control Block: a kernel data structure storing process state, registers, and scheduling info', level: 0 },
    ],
    boldTerms: ['Process', 'Thread', 'Context Switch', 'Process Control Block'],
    notes: null,
  },
  {
    index: 2,
    title: 'Process Lifecycle Steps',
    bullets: [
      { text: '1. New state where the operating system creates the process', level: 0 },
      { text: '2. Ready state waiting in the queue for CPU assignment', level: 0 },
      { text: '3. Running state actively executing instructions on a processor core', level: 0 },
      { text: '4. Waiting state blocked until an I/O event or signal completes', level: 0 },
      { text: '5. Terminated state releasing allocated memory and kernel handles', level: 0 },
    ],
    boldTerms: ['New', 'Ready', 'Running', 'Waiting', 'Terminated'],
    notes: null,
  },
  {
    index: 3,
    title: 'CPU Scheduling',
    bullets: [
      { text: 'Scheduler: the kernel component that decides which ready process runs next on the CPU', level: 0 },
      { text: 'Time Quantum: a fixed slice of CPU time allocated to each process in Round Robin scheduling', level: 0 },
      { text: 'Starvation: a condition where a low-priority process waits indefinitely for CPU resources', level: 0 },
      { text: 'Aging: gradually increasing the priority of waiting processes to prevent indefinite starvation', level: 0 },
    ],
    boldTerms: ['Scheduler', 'Time Quantum', 'Starvation', 'Aging'],
    notes: null,
  },
  {
    index: 4,
    title: 'Synchronization and Deadlocks',
    bullets: [
      { text: 'Mutex: a mutual exclusion lock allowing only one thread inside a critical section at a time', level: 0 },
      { text: 'Semaphore: an integer signaling variable used to control access to shared finite resources', level: 0 },
      { text: 'Deadlock: a permanent stall where processes wait cyclically for resources held by each other', level: 0 },
      { text: 'Race Condition: unpredictable output caused when concurrent threads access shared state unsafely', level: 0 },
    ],
    boldTerms: ['Mutex', 'Semaphore', 'Deadlock', 'Race Condition'],
    notes: null,
  },
  {
    index: 5,
    title: 'Memory Management',
    bullets: [
      { text: 'Virtual Memory: an abstraction that gives each process a large contiguous private address space', level: 0 },
      { text: 'Paging: dividing physical memory into fixed frames and logical memory into equal-sized pages', level: 0 },
      { text: 'Page Fault: an interrupt triggered when a process accesses a page not currently in physical RAM', level: 0 },
      { text: 'Thrashing: excessive paging activity where the CPU spends more time swapping than executing code', level: 0 },
    ],
    boldTerms: ['Virtual Memory', 'Paging', 'Page Fault', 'Thrashing'],
    notes: null,
  },
  {
    index: 6,
    title: 'Page Replacement Process',
    bullets: [
      { text: '1. CPU requests a virtual address that maps to an invalid page table entry', level: 0 },
      { text: '2. Operating system traps the page fault and locates the page on secondary storage', level: 0 },
      { text: '3. Kernel selects a victim frame using an algorithm such as Least Recently Used', level: 0 },
      { text: '4. Required page is loaded into RAM and the page table entry is marked valid', level: 0 },
    ],
    boldTerms: ['Least Recently Used'],
    notes: null,
  },
];

const OS_MODULE_2_SLIDES: Slide[] = [
  {
    index: 1,
    title: 'File Systems',
    bullets: [
      { text: 'Inode: a metadata structure storing file permissions, ownership, size, and disk block pointers', level: 0 },
      { text: 'Journaling: recording pending file system changes in a log before committing them to disk', level: 0 },
      { text: 'Mount Point: an empty directory path where a storage partition is attached to the file tree', level: 0 },
      { text: 'Fragmentation: wasted disk or memory space scattered across small non-contiguous free blocks', level: 0 },
    ],
    boldTerms: ['Inode', 'Journaling', 'Mount Point', 'Fragmentation'],
    notes: null,
  },
  {
    index: 2,
    title: 'Storage & Caching',
    bullets: [
      { text: 'Buffer Cache: an in-memory region storing recently accessed disk blocks to speed up I/O', level: 0 },
      { text: 'RAID: combining multiple physical drives for improved fault tolerance and parallel throughput', level: 0 },
      { text: 'DMA: direct hardware transfer between I/O devices and RAM without occupying the CPU per byte', level: 0 },
      { text: 'System Call: a controlled interface allowing user-space programs to request privileged kernel services', level: 0 },
    ],
    boldTerms: ['Buffer Cache', 'RAID', 'DMA', 'System Call'],
    notes: null,
  },
];

const AR_NETWORKS_SLIDES: Slide[] = [
  {
    index: 1,
    title: 'أساسيات الشبكات الحاسوبية',
    bullets: [
      { text: 'بروتوكول الشبكة: مجموعة قواعد قياسية تحدد طريقة تبادل البيانات وتنسيقها بين الأجهزة المتصلة', level: 0 },
      { text: 'عنوان IP: معرّف رقمي فريد يُخصّص لكل جهاز على الشبكة لتوجيه الحزم بدقة إلى وجهتها', level: 0 },
      { text: 'الموجّه: جهاز شبكي يربط بين شبكات مختلفة ويختار أفضل مسار لتمرير حزم البيانات', level: 0 },
      { text: 'المبدّل: جهاز يربط الأجهزة داخل الشبكة المحلية ويوجه الإطارات بناءً على عنوان MAC', level: 0 },
    ],
    boldTerms: ['بروتوكول الشبكة', 'عنوان IP', 'الموجّه', 'المبدّل'],
    notes: null,
  },
  {
    index: 2,
    title: 'مراحل المصافحة الثلاثية في TCP',
    bullets: [
      { text: '1. يرسل العميل حزمة SYN لطلب بدء اتصال موثوق مع الخادم', level: 0 },
      { text: '2. يرد الخادم بحزمة SYN-ACK لتأكيد الاستلام وقبول إنشاء الاتصال', level: 0 },
      { text: '3. يرسل العميل حزمة ACK النهائية لبدء تبادل البيانات بشكل متزامن', level: 0 },
    ],
    boldTerms: ['SYN', 'SYN-ACK', 'ACK'],
    notes: null,
  },
  {
    index: 3,
    title: 'خدمات التطبيقات والأمان',
    bullets: [
      { text: 'نظام DNS: خدمة موزعة تترجم أسماء النطاقات المقروءة إلى عناوين IP رقمية للشبكة', level: 0 },
      { text: 'بروتوكول HTTP: بروتوكول طبقة التطبيقات المسؤول عن نقل صفحات الويب بين المتصفح والخادم', level: 0 },
      { text: 'التشفير: تحويل البيانات المقروءة إلى صيغة مشفرة لحمايتها من التنصت أثناء النقل', level: 0 },
      { text: 'جدار الحماية: نظام أمني يراقب حركة المرور الشبكية ويمنع الاتصالات غير المصرح بها', level: 0 },
    ],
    boldTerms: ['نظام DNS', 'بروتوكول HTTP', 'التشفير', 'جدار الحماية'],
    notes: null,
  },
  {
    index: 4,
    title: 'الأداء وجودة الخدمة',
    bullets: [
      { text: 'زمن الاستجابة: المدة الزمنية التي تستغرقها حزمة البيانات للانتقال من المصدر إلى الوجهة', level: 0 },
      { text: 'عرض النطاق: أقصى كمية من البيانات يمكن نقلها عبر قناة الاتصال خلال ثانية واحدة', level: 0 },
      { text: 'فقدان الحزم: عدم وصول بعض حزم البيانات إلى وجهتها بسبب ازدحام الشبكة أو أخطاء الإرسال', level: 0 },
      { text: 'التوجيه الديناميكي: تحديث جداول المسارات تلقائياً عند تغير حالة الروابط في الشبكة', level: 0 },
    ],
    boldTerms: ['زمن الاستجابة', 'عرض النطاق', 'فقدان الحزم', 'التوجيه الديناميكي'],
    notes: null,
  },
];

export function createDemoCourseBundle(language: 'ar' | 'en'): CourseBundle {
  if (language === 'ar') {
    const courseId = 'course_demo_ar_net201';
    const built = buildModuleCurriculum({
      courseId,
      title: 'مقدمة في شبكات الحاسوب',
      fileName: 'Lecture_01_Networks_AR.pptx',
      slides: AR_NETWORKS_SLIDES,
      order: 1,
      existingModuleCount: 0,
      rng: createSeededRng(2025),
    });

    return {
      course: {
        id: courseId,
        code: 'NET 201',
        name: 'شبكات الحاسوب',
        createdAt: Date.now(),
        moduleIds: [built.module.id],
      },
      modules: [built.module],
      lessons: built.lessons,
    };
  }

  const courseId = 'course_demo_en_cs101';
  const mod1 = buildModuleCurriculum({
    courseId,
    title: 'Processes, Scheduling & Memory',
    fileName: 'Week03_OS_Core.pdf',
    slides: OS_MODULE_1_SLIDES,
    order: 1,
    existingModuleCount: 0,
    rng: createSeededRng(101),
  });

  const mod2 = buildModuleCurriculum({
    courseId,
    title: 'File Systems & Storage I/O',
    fileName: 'Week04_FileSystems.pptx',
    slides: OS_MODULE_2_SLIDES,
    order: 2,
    existingModuleCount: 1,
    rng: createSeededRng(202),
  });

  return {
    course: {
      id: courseId,
      code: 'CS 301',
      name: 'Operating Systems',
      createdAt: Date.now(),
      moduleIds: [mod1.module.id, mod2.module.id],
    },
    modules: [mod1.module, mod2.module],
    lessons: [...mod1.lessons, ...mod2.lessons],
  };
}
