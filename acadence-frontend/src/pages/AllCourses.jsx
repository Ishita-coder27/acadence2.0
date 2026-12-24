// src/pages/AllCourses.jsx
import React, { useState, useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaStar, FaStarHalfAlt, FaRegStar, FaRobot } from "react-icons/fa";
import toast from "react-hot-toast";
import axios from "axios";
import devImg from "../assets/dev.png";
import completeImg from "../assets/complete.png";
import dsaImg from "../assets/dsa.png";
import webdev from "../assets/webdev.png";
import art from "../assets/art.png";
import it from "../assets/it.png";
import jobs from "../assets/jobs.png";
import cyber from "../assets/cyber.png";
import ui from "../assets/ui.png";
import aws from "../assets/aws.png";
import datasci from "../assets/datasci.png";
import python1 from "../assets/python1.png";
import GenerateCourseDialog from "../components/GenerateCourseDialog";
import { AuthContext } from "../context/AuthContext";
import API_BASE_URL from "../config";
import { api, messageOf } from "../lib/api";

export default function Courses() {
  // A course suggested on the dashboard, or a topic sent by Voca AI, opens the
  // generator already filled in.
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const topic = params.get("topic")?.trim().slice(0, 120);
  const suggestion =
    location.state?.suggestion || (topic ? { title: topic, difficulty: params.get("level") } : undefined);
  const [fromNotes, setFromNotes] = useState(params.has("notes"));
  const [isDialogOpen, setIsDialogOpen] = useState(Boolean(suggestion) || fromNotes);
  const [isGenerating, setIsGenerating] = useState(false);
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();
  const allCourses = [
    {
      id: 1,
      title: "Python for Beginners",
      description: "Master Python basics and start coding right away.",
      image: python1,
      rating: 4.6,
      learners: "49.9M",
      price: "₹499",
      oldPrice: "₹2,499",
      link: "https://www.udemy.com/course/complete-python-bootcamp/?couponCode=IND21PM",
    },
    {
      id: 2,
      title: "Complete Web Development Course",
      description: "Learn React, Node, MongoDB and build real-world apps.",
      image: webdev,
      rating: 4.7,
      learners: "22M",
      price: "₹679",
      oldPrice: "₹3,949",
      link: "https://www.udemy.com/course/web-dev-master/?couponCode=IND21PM",
    },
    {
      id: 3,
      title: "Data Science & Machine Learning",
      description: "Become a data wizard with ML models, Pandas, NumPy, and more.",
      image: datasci,
      rating: 4.5,
      learners: "8M",
      price: "₹579",
      oldPrice: "₹829",
      link: "https://www.udemy.com/course/complete-machine-learning-nlp-bootcamp-mlops-deployment/?couponCode=IND21PM",
    },
    {
      id: 4,
      title: "Artificial Intelligence & Deep Learning",
      description: "Understand AI and build neural networks from scratch.",
      image: art,
      rating: 4.8,
      learners: "12M",
      price: "₹599",
      oldPrice: "₹859",
      link: "https://www.udemy.com/course/artificial-intelligence-with-machine-learning-deep-learning/?couponCode=IND21PM",
    },
    {
      id: 5,
      title: "Cloud Computing with AWS",
      description: "Master AWS cloud services and deploy scalable apps.",
      image: aws,
      rating: 4.6,
      learners: "6.5M",
      price: "₹699",
      oldPrice: "₹2,199",
      link: "https://www.udemy.com/course/introduction-to-cloud-computing-on-amazon-aws-for-beginners/?couponCode=IND21PM",
    },
    {
      id: 6,
      title: "Cybersecurity Fundamentals",
      description: "Learn ethical hacking, firewalls, and network security.",
      image: cyber,
      rating: 4.4,
      learners: "4M",
      price: "₹499",
      oldPrice: "₹1,799",
      tag: "New",
      link: "https://www.udemy.com/course/cybersecurity-from-beginner-to-expert/?couponCode=IND21PM",
    },
    {
      id: 7,
      title: "UI/UX Design Masterclass",
      description: "Design user-friendly interfaces with Figma and Adobe XD.",
      image: ui,
      rating: 4.7,
      learners: "5M",
      price: "₹799",
      oldPrice: "₹2,999",
      link: "https://www.udemy.com/course/learn-figma-uiux-design-masterclass-from-beginner-to-pro/?couponCode=IND21PM",
    },
    {
      id: 8,
      title: "DevOps & CI/CD Pipeline",
      description: "Learn Docker, Kubernetes, and automate deployments.",
      image: devImg,
      rating: 4.5,
      learners: "3M",
      price: "₹899",
      oldPrice: "₹3,499",
      tag: "Trending",
      link: "https://www.udemy.com/course/jenkins-ci-cd-pipelines-devops-for-beginners/?couponCode=IND21PM",
    },
    {
      id: 9,
      title: "IT & Networking Basics",
      description: "Understand IT systems, servers, and network management.",
      image: it,
      rating: 4.3,
      learners: "2.5M",
      price: "₹459",
      oldPrice: "₹1,299",
      link: "https://www.udemy.com/course/it-fundamentals-for-beginners/?couponCode=IND21PM",
    },
    {
      id: 10,
      title: "Mastering Data Structures & Algorithms using C and C++",
      description: "Learn DSA with C/C++ and sharpen problem-solving skills.",
      image: dsaImg,
      rating: 4.7,
      learners: "22M",
      price: "₹679",
      oldPrice: "₹3,949",
      link: "https://www.udemy.com/home/my-courses/learning/",
    },
  ];

  const makeFromNotes = async ({ notes, difficulty, numberOfLessons }) => {
    setIsGenerating(true);
    try {
      const { course } = await api("post", `/generate-course/notes?${new URLSearchParams({ difficulty, numberOfLessons })}`, notes.file, {
        headers: { "Content-Type": notes.type },
        transformRequest: [(body) => body], // send the file or text as it is
      });
      navigate(`/course/${course._id}`);
    } catch (error) {
      toast.error(messageOf(error), { duration: 6000 });
    } finally {
      setIsGenerating(false);
    }
  };

  const openDialog = (notes) => {
    setFromNotes(notes);
    setIsDialogOpen(true);
  };

  const handleGenerateCourse = async (formData) => {
    if (formData.notes) return makeFromNotes(formData);
    setIsGenerating(true);
    console.log("🚀 Starting course generation...");
    console.log("Form data:", formData);
    
    // Get token from localStorage directly
    const authToken = localStorage.getItem('token');
    
    // Check if user is logged in
    const user = localStorage.getItem('user');
    
    if (!authToken) {
      toast.error("Please login to generate courses");
      setIsGenerating(false);
      navigate('/login');
      return;
    }
    
    // Try to decode the JWT to check if it's valid
    try {
      const payload = JSON.parse(atob(authToken.split('.')[1]));
          
      if (payload.exp * 1000 < Date.now()) {
        toast.error("Your session has expired. Please login again.");
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }
    } catch (err) {
      console.error("Error parsing token:", err);
      toast.error("Invalid token. Please login again.");
      navigate('/login');
      return;
    }
    
    try {
      console.log("📡 Sending request to:", `${API_BASE_URL}/api/generate-course`);
      const response = await axios.post(
        `${API_BASE_URL}/api/generate-course`,
        {
          topic: formData.topic,
          difficulty: formData.difficulty,
          numberOfLessons: parseInt(formData.numberOfLessons),
        },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      console.log("✅ Course generated successfully!");
      console.log("Response:", response.data);
      
      toast.success("Course generated successfully!");
      setIsDialogOpen(false);
      
      // Navigate to the generated course details page
      const courseId = response.data.course._id;
      console.log("Navigating to course:", courseId);
      navigate(`/course/${courseId}`);
    } catch (error) {
      console.error("❌ Error generating course:", error);
      
      // Fallback to quick template-based generation if AI fails
      if (error.response?.status === 500 || error.message?.includes('parse') || error.message?.includes('Network')) {
        console.log("⚡ Attempting quick template generation...");
        try {
          const fallbackResponse = await axios.post(
            `${API_BASE_URL}/api/generate-course/quick`,
            {
              topic: formData.topic,
              difficulty: formData.difficulty,
              numberOfLessons: parseInt(formData.numberOfLessons),
            },
            {
              headers: {
                Authorization: `Bearer ${authToken}`,
                "Content-Type": "application/json",
              },
            }
          );
          
          toast("The AI couldn't write this one, so you got a simple outline. Try again later for full lessons.", { duration: 7000 });
          setIsDialogOpen(false);
          navigate(`/course/${fallbackResponse.data.course._id}`);
          return;
        } catch (fallbackError) {
          console.error("❌ Fallback also failed:", fallbackError);
        }
      }
      
      console.error("Error response:", error.response?.data);
      console.error("Full error response object:", JSON.stringify(error.response?.data, null, 2));
      console.error("Error status:", error.response?.status);
      console.error("Error message:", error.message);
      
      // Handle authentication errors
      if (error.response?.status === 403 || error.response?.status === 401) {
        toast.error("Your session has expired. Please login again.");
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
        return;
      }
      
      // Handle 503 Service Overloaded errors specially
      if (error.response?.status === 503) {
        const suggestion = error.response?.data?.suggestion || "Please wait a moment and try again.";
        toast.error(
          `AI service is busy right now. ${suggestion}`,
          { duration: 5000 }
        );
        console.error("📋 AI Service Overloaded:");
        console.error("- Suggestion:", error.response.data.suggestion);
        console.error("- Technical Details:", error.response.data.technicalDetails);
        return;
      }
      
      const errorMessage = error.response?.data?.error 
        || error.response?.data?.details
        || error.response?.data?.message
        || error.message
        || "Failed to generate course. Please try again.";
      
      // Show detailed error in console for debugging
      if (error.response?.data) {
        console.error("📋 Detailed error info:");
        console.error("- Error:", error.response.data.error);
        console.error("- Details:", error.response.data.details);
        console.error("- Error Type:", error.response.data.errorType);
        console.error("- Message:", error.response.data.message);
      }
      
      toast.error(errorMessage);
    } finally {
      setIsGenerating(false);
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (rating >= i) stars.push(<FaStar key={i} />);
      else if (rating >= i - 0.5) stars.push(<FaStarHalfAlt key={i} />);
      else stars.push(<FaRegStar key={i} />);
    }
    return stars;
  };

  return (
    <div className="min-h-screen pt-16 pb-12 px-6" style={{ color: 'var(--color-text-primary)' }}>
      <div className="max-w-7xl mx-auto">
        {/* Header with Generate Button */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-10">
          <div>
            <h1 className="text-4xl font-bold mb-2">All Courses</h1>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              Browse from our top-rated courses and start learning
            </p>
          </div>
          <div className="study-actions mt-4 md:mt-0">
            <button className="s-btn" onClick={() => openDialog(false)}><FaRobot aria-hidden="true" /> Make a course</button>
            <button className="s-btn quiet" onClick={() => openDialog(true)}>Use my notes</button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
          {allCourses.map((course) => (
            <div
              key={course.id}
              className="rounded-xl overflow-hidden shadow-md hover:shadow-xl transform transition hover:scale-105 flex flex-col h-full border"
              style={{
                backgroundColor: 'var(--color-bg-elevated)',
                borderColor: 'var(--color-border-light)'
              }}
            >
              <img
                src={course.image}
                alt={course.title}
                className="w-full h-40 object-contain bg-white"
                onError={(e) =>
                  (e.target.src =
                    "https://via.placeholder.com/300x150?text=Course+Image")
                }
              />
              <div className="p-4 flex flex-col flex-1">
                <h3 className="font-semibold text-lg" style={{ color: 'var(--color-text-primary)' }}>{course.title}</h3>
                <p className="text-sm mt-1 line-clamp-2" style={{ color: 'var(--color-text-secondary)' }}>
                  {course.description}
                </p>

                <div className="flex items-center gap-2 mt-2" style={{ color: 'var(--color-warning)' }}>
                  {renderStars(course.rating)}
                  <span className="text-sm ml-2" style={{ color: 'var(--color-text-tertiary)' }}>
                    {course.rating} • {course.learners} learners
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <span className="font-bold" style={{ color: 'var(--s-accent-ink)' }}>{course.price}</span>
                  <span className="line-through text-sm" style={{ color: 'var(--color-text-tertiary)' }}>
                    {course.oldPrice}
                  </span>
                </div>

                <a
                  href={course.link ? course.link : "#"}
                  target={course.link ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  className="w-full mt-auto py-2.5 rounded-lg font-semibold text-center block transition-all duration-200"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-text-inverse)'
                  }}
                  onMouseEnter={(e) => e.target.style.opacity = '0.9'}
                  onMouseLeave={(e) => e.target.style.opacity = '1'}
                >
                  Enroll Now
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Generate Course Dialog */}
      <GenerateCourseDialog
        key={fromNotes ? "notes" : "topic"}
        fromNotes={fromNotes}
        isOpen={isDialogOpen}
        suggestion={suggestion}
        onClose={() => setIsDialogOpen(false)}
        onGenerate={handleGenerateCourse}
        isGenerating={isGenerating}
      />
    </div>
  );
}
